"use client";
import { useState } from "react";
import axios from "axios";
import { methodName } from "@/app/lib/delivery";
import { rupees } from "@/app/lib/format";
import OrderStatus from "./OrderStatus";

const FILTERS = [["all", "All"], ["pack", "To pack"], ["shipped", "On the way"], ["delivered", "Delivered"], ["cancelled", "Cancelled"]];
const matches = (order, filter) => filter === "all" || (filter === "pack" ? ["pending", "processing"].includes(order.status) : order.status === filter);
const LOOK = { pending: "bg-[var(--sun)]", processing: "bg-[var(--sun)]", shipped: "bg-[#dbe7ff]", delivered: "bg-[#d9f2e2]", cancelled: "bg-[#fbdcdc]" };
const when = (value) => new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const place = (address = {}) => [address.street, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(", ") || "Not given";
const number = (id) => `#${String(id).slice(-6).toUpperCase()}`;

function Payment({ payment, reload }) {
  const [busy, setBusy] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [charge, setCharge] = useState("");
  const cash = payment.method === "COD";
  const [error, setError] = useState("");
  const act = async (action, body) => {
    setBusy(action);
    setError("");
    try {
      await axios.put(`/api/payments/${action}`, { paymentId: payment.paymentId, ...body });
      await reload();
    } catch (problem) {
      setError(problem.response?.data?.message || "That didn't work. Please try again.");
    } finally {
      setBusy("");
    }
  };
  const { mobileNumber, bankName, accountNumber } = payment.gatewayDetails || {};
  const facts = [[cash ? "Reference" : "Transaction ID", payment.paymentRef], [cash ? "Call the customer on" : "Paid from", mobileNumber || [bankName, accountNumber].filter(Boolean).join(", ")], ["Phone on the account", payment.user?.number], ["Email", payment.user?.email], ["Deliver to", place(payment.shippingAddress)], ...(payment.couponCode ? [["Coupon", `${payment.couponCode}, ${rupees(payment.couponDiscount)} off`]] : [])].filter(([, value]) => value);

  return (
    <li className="rounded-2xl bg-white p-5 text-[var(--ink)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-2xl font-bold">{rupees(payment.amount)}</p><p>{payment.user?.name || "Removed customer"}, {methodName(payment.method)}, {when(payment.createdAt)}</p></div>
        {payment.paymentProofUrl && <a href={payment.paymentProofUrl} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center rounded-full border border-[var(--ink)] px-5 font-semibold">See the receipt</a>}
      </div>
      <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">{facts.map(([name, value]) => <div key={name}><dt className="text-[15px] text-[var(--ink-soft)]">{name}</dt><dd className="break-words font-semibold">{/^03\d{9}$/.test(value) ? <a href={`tel:${value}`} className="underline">{value}</a> : value}</dd></div>)}</dl>
      <ul className="mt-4 border-t border-[var(--line)] pt-3">{payment.cartSnapshot?.map((item, index) => <li key={index} className="flex justify-between gap-4 py-1"><span>{item.quantity} x {item.productName || "Product"}</span><span className="shrink-0">{rupees(item.price * item.quantity)}</span></li>)}</ul>
      {error && <p role="alert" className="mt-3 font-semibold text-[var(--sale)]">{error}</p>}
      {rejecting ? (
        <form onSubmit={(event) => { event.preventDefault(); act("reject", { reviewNote: note }); }} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1 font-semibold">Why? The customer will read this.<input autoFocus required maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} className="h-12 rounded-xl border border-[#8a8a86] px-4 font-normal" /></label>
          <button disabled={Boolean(busy)} className="h-12 rounded-full bg-[var(--sale)] px-6 font-semibold text-white">{busy ? "Sending" : cash ? "Refuse order" : "Reject payment"}</button>
          <button type="button" onClick={() => setRejecting(false)} className="h-12 px-2 font-semibold underline underline-offset-4">Go back</button>
        </form>
      ) : (
        <form onSubmit={(event) => { event.preventDefault(); act("approve", { deliveryCharge: charge }); }} className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 font-semibold">Delivery charge in Rs.{!cash && " (optional)"}<input type="number" inputMode="numeric" min="0" max="50000" step="1" required={cash} value={charge} onChange={(event) => setCharge(event.target.value)} className="h-12 w-56 rounded-xl border border-[#8a8a86] px-4 font-normal" /></label>
          <button disabled={Boolean(busy)} className="h-12 rounded-full bg-[var(--sun)] px-7 font-bold hover:bg-[var(--ink)] hover:text-white disabled:opacity-60">{busy === "approve" ? "Creating the order" : cash ? "Confirm order" : "Approve and create order"}</button>
          <button type="button" disabled={Boolean(busy)} onClick={() => setRejecting(true)} className="h-12 rounded-full border border-[var(--ink)] px-6 font-semibold">{cash ? "Refuse" : "Reject"}</button>
        </form>
      )}
    </li>
  );
}

export default function OrdersPanel({ orders, payments, reload }) {
  const [filter, setFilter] = useState("all");
  const [term, setTerm] = useState("");
  const [count, setCount] = useState(20);
  if (!orders) return <p role="status" className="rounded-2xl bg-white p-8">Loading orders</p>;

  const text = term.trim().toLowerCase().replace(/^#/, "");
  const found = orders.filter((order) => !text || [order.orderId, order.user?.name, order.user?.email, order.user?.number, order.trackingNumber, order.paymentRef].some((value) => String(value || "").toLowerCase().includes(text)));
  const shown = found.filter((order) => matches(order, filter));

  return (
    <div className="flex flex-col gap-7">
      {payments.length > 0 && (
        <section className="rounded-3xl bg-[#0c0c0d] p-4 text-white sm:p-7">
          <h2 className="display text-2xl sm:text-3xl">{payments.length} new {payments.length === 1 ? "order" : "orders"} to check</h2>
          <p className="mb-5 mt-1 text-white/80">Cash on delivery: call the customer, agree the delivery charge, then confirm. Paid orders: check that the money arrived first.</p>
          <ul className="flex flex-col gap-4">{payments.map((payment) => <Payment key={payment.paymentId} payment={payment} reload={reload} />)}</ul>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Show orders" className="no-scrollbar flex max-w-full overflow-x-auto rounded-full bg-white p-1">
          {FILTERS.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => { setFilter(id); setCount(20); }} className={`h-10 shrink-0 rounded-full px-4 font-semibold ${filter === id ? "bg-[var(--ink)] text-white" : "hover:bg-[var(--surface-2)]"}`}>{label} {found.filter((order) => matches(order, id)).length}</button>)}
        </div>
        <input type="search" aria-label="Search orders" placeholder="Name, phone or order number" value={term} onChange={(event) => { setTerm(event.target.value); setCount(20); }} className="h-12 w-full rounded-full border border-[#8a8a86] bg-white px-5 sm:w-80" />
      </div>

      {!shown.length && <p className="rounded-2xl bg-white px-6 py-16 text-center text-xl font-bold">{orders.length ? "No orders match." : "No orders yet. They show here once you confirm them."}</p>}
      <ul className="flex flex-col gap-3">
        {shown.slice(0, count).map((order) => (
          <li key={order.orderId}>
            <details className="group rounded-2xl bg-white">
              <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-5 gap-y-1 p-5 md:grid-cols-[1.1fr_1.6fr_1fr_auto] [&::-webkit-details-marker]:hidden">
                <span><strong className="block text-lg">{number(order.orderId)}</strong><span className="text-[15px] text-[var(--ink-soft)]">{when(order.createdAt)}</span></span>
                <span className="min-w-0 max-md:order-3"><strong className="block truncate">{order.user?.name || "Removed customer"}</strong><span className="block truncate text-[15px] text-[var(--ink-soft)]">{order.items?.map((item) => `${item.quantity} x ${item.productName || "Product"}`).join(", ")}</span></span>
                <strong className="text-right text-lg md:text-left">{rupees(order.totalAmount)}</strong>
                <span className={`justify-self-end rounded-full px-4 py-1.5 font-semibold capitalize max-md:order-4 ${LOOK[order.status] || "bg-[var(--surface-2)]"}`}>{order.status}</span>
              </summary>
              <div className="border-t border-[var(--line)] p-5">
                <OrderStatus order={order} onSaved={reload} />
                <div className="grid gap-7 lg:grid-cols-[1.4fr_1fr]">
                  <div>
                    <ul>{order.items?.map((item, index) => <li key={index} className="flex justify-between gap-4 border-b border-[var(--line)] py-3"><span>{item.quantity} x {item.productName || "Product"}</span><span className="shrink-0 font-semibold">{rupees(item.price * item.quantity)}</span></li>)}</ul>
                    {order.couponDiscount > 0 && <p className="mt-3 flex justify-between"><span>Code {order.couponCode}</span><span>-{rupees(order.couponDiscount)}</span></p>}
                    <p className="mt-3 flex justify-between text-lg font-bold"><span>Total</span><span>{rupees(order.totalAmount)}</span></p>
                    <p className="mt-1 flex justify-between"><span>Delivery charge, paid separately</span><span>{order.deliveryCharge === null ? "Not set" : rupees(order.deliveryCharge)}</span></p>
                    {order.paymentMethod === "COD" && !["delivered", "cancelled"].includes(order.status) && <p className="mt-3 flex justify-between rounded-xl bg-[var(--sun)] px-4 py-3 font-bold"><span>Rider collects</span><span>{rupees(order.totalAmount + (order.deliveryCharge || 0))}</span></p>}
                  </div>
                  <dl className="flex flex-col gap-4">
                    <div><dt className="font-bold">Customer</dt><dd>{order.user?.name || "Removed customer"}{order.user?.number && <><br /><a href={`tel:${order.user.number}`} className="underline">{order.user.number}</a></>}{order.user?.email && <><br />{order.user.email}</>}</dd></div>
                    <div><dt className="font-bold">Deliver to</dt><dd>{place(order.shippingAddress)}</dd></div>
                    <div><dt className="font-bold">Payment</dt><dd>{methodName(order.paymentMethod)}{order.paymentMethod === "COD" && (order.paymentStatus === "completed" ? ", paid" : ", not paid yet")}{order.paymentRef && `, ${order.paymentRef}`}</dd></div>
                  </dl>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
      {shown.length > count && <button type="button" onClick={() => setCount(count + 20)} className="h-12 self-center rounded-full border border-[var(--ink)] bg-white px-7 font-semibold">Show more orders</button>}
    </div>
  );
}
