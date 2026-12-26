"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { COD_NOTE, methodName, RETURN_NOTE } from "@/app/lib/delivery";
import { FiCheck, FiCopy, FiX } from "react-icons/fi";
import { useStore } from "@/app/context/StoreContext";
import { FALLBACK_IMAGE, rupees, SHOP, thumb } from "@/app/lib/format";
import AccountPage, { day, EmptyState, orderNumber, useAccountData } from "../../account/AccountPage";

const STEPS = [["pending", "Order placed"], ["processing", "Being packed"], ["shipped", "On its way"], ["delivered", "Delivered"]];
const HEADLINE = { pending: "We have your order", processing: "Your order is being packed", shipped: "Your order is on its way", delivered: "Delivered", cancelled: "Cancelled" };

function Timeline({ order }) {
  const at = STEPS.findIndex(([key]) => key === order.status);
  return (
    <ol className="grid gap-0 sm:grid-cols-4">
      {STEPS.map(([key, label], index) => {
        const done = index <= at;
        const date = key === "pending" ? order.createdAt : done && order.statusDates?.[key];
        return (
          <li key={key} aria-current={index === at ? "step" : undefined} className="relative flex gap-4 pb-6 last:pb-0 sm:block sm:pb-0">
            {index > 0 && <span aria-hidden="true" className={`absolute bottom-full left-[15px] h-6 w-[3px] -translate-x-1/2 sm:bottom-auto sm:left-auto sm:right-full sm:top-[15px] sm:h-[3px] sm:w-full sm:-translate-y-1/2 sm:translate-x-0 ${done ? "bg-[var(--ink)]" : "bg-[var(--line)]"}`} />}
            <span className={`relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${index === at ? "bg-[var(--sun)] text-[var(--ink)] ring-4 ring-[var(--ink)]" : done ? "bg-[var(--ink)] text-white" : "border-[3px] border-[var(--line)] bg-white"}`}>{done && <FiCheck strokeWidth={3} />}</span>
            <span className="block sm:mt-3">
              <span className={`block ${done ? "font-bold" : "text-[var(--ink-soft)]"}`}>{label}</span>
              {date && <span className="block text-[15px] text-[var(--ink-soft)]">{day(date)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Order({ order, open }) {
  const { notify } = useStore();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.trackingNumber);
      notify("Tracking number copied.");
    } catch {
      notify("Copying didn't work. Select the number and copy it by hand.");
    }
  };
  const { street, city, state, postalCode, country } = order.shippingAddress || {};
  const cancelled = order.status === "cancelled";
  const cash = order.paymentMethod === "COD";
  const toPay = cash && !cancelled && order.status !== "delivered";
  const charge = order.deliveryCharge;
  const subtotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <article id={`order-${order.orderId}`} className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
      <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2 p-5 sm:p-7">
        <div>
          <h2 className="text-2xl font-bold">{HEADLINE[order.status] || order.status}</h2>
          <p className="mt-1 text-[var(--ink-soft)]">Order {orderNumber(order.orderId)}, placed {day(order.createdAt)}</p>
        </div>
        <p className="text-2xl font-bold">{rupees(order.totalAmount)}</p>
      </header>

      <div className="border-y border-[var(--line)] bg-[var(--surface-2)] p-5 sm:p-7">
        {cancelled ? (
          <p className="flex items-start gap-3"><FiX className="mt-1 shrink-0 text-xl text-[var(--sale)]" /><span>This order was cancelled{order.statusDates?.cancelled && ` on ${day(order.statusDates.cancelled)}`}. {cash ? "Questions? Call" : "Paid already? Call"} <a href="tel:+923042454893" className="font-semibold underline">0304 2454893</a>{!cash && " about your money"}.</span></p>
        ) : <Timeline order={order} />}
        {toPay && <p className="mt-6 rounded-xl bg-white px-4 py-3 text-lg"><strong>Pay the rider {rupees(order.totalAmount + (charge || 0))}</strong>{charge === null ? " plus the delivery charge." : charge > 0 ? `, with ${rupees(charge)} for delivery.` : ". Delivery is free."}</p>}
        {!cancelled && order.status !== "delivered" && <p className="mt-4">{RETURN_NOTE}</p>}
        {!cancelled && (order.trackingNumber || order.courier) && (
          <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-white px-4 py-3">
            {order.courier && <span>Sent with <strong>{order.courier}</strong></span>}
            {order.trackingNumber && <span>Tracking number <strong className="break-all">{order.trackingNumber}</strong></span>}
            {order.trackingNumber && <button type="button" onClick={copy} className="flex h-10 items-center gap-2 font-semibold underline underline-offset-4"><FiCopy />Copy</button>}
          </p>
        )}
      </div>

      <details open={open} className="group">
        <summary className="flex cursor-pointer list-none items-center gap-4 p-5 font-semibold sm:px-7 [&::-webkit-details-marker]:hidden">
          <span className="flex -space-x-3">
            {order.items.slice(0, 4).map((item, index) => <img key={index} src={thumb(item.photo || FALLBACK_IMAGE)} alt="" className="h-14 w-14 rounded-lg border border-[var(--line)] bg-white object-contain p-1" />)}
          </span>
          <span className="ml-auto underline underline-offset-4"><span className="group-open:hidden">Show details</span><span className="hidden group-open:inline">Hide details</span></span>
        </summary>
        <div className="grid gap-9 px-5 pb-7 sm:px-7 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <ul className="border-t border-[var(--line)]">
              {order.items.map((item, index) => (
                <li key={index} className="flex items-center justify-between gap-4 border-b border-[var(--line)] py-4">
                  <div className="min-w-0">
                    {item.productId ? <Link href={`/product/${item.productId}`} className="font-semibold hover:underline">{item.productName}</Link> : <span className="font-semibold">{item.productName}</span>}
                    <p className="text-[var(--ink-soft)]">{item.quantity} at {rupees(item.price)}</p>
                    {order.status === "delivered" && item.productId && !item.reviewed && <Link href={`/product/${item.productId}#reviews`} className="text-[15px] font-semibold underline underline-offset-4">Write a review</Link>}
                  </div>
                  <p className="shrink-0 font-semibold">{rupees(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            {order.couponDiscount > 0 && (
              <>
                <p className="mt-4 flex justify-between"><span>Items</span><span>{rupees(subtotal)}</span></p>
                <p className="mt-1 flex justify-between"><span>Code {order.couponCode}</span><span>-{rupees(order.couponDiscount)}</span></p>
              </>
            )}
            <p className="mt-3 flex justify-between text-lg font-bold"><span>Total</span><span>{rupees(order.totalAmount)}</span></p>
            <p className="mt-1 flex justify-between"><span>Delivery charge, paid separately</span><span>{charge === null ? "Not set yet" : charge > 0 ? rupees(charge) : "Free"}</span></p>
          </div>
          <div className="flex flex-col gap-6">
            <div>
              <h3 className="font-bold">Delivery address</h3>
              <p className="mt-1">{[street, city, state, postalCode, country].filter(Boolean).join(", ") || "Not given"}</p>
            </div>
            <div>
              <h3 className="font-bold">Payment</h3>
              <p className="mt-1">{methodName(order.paymentMethod)}{order.paymentStatus === "completed" && (cash ? ", paid" : ", approved")}</p>
              {order.paymentRef && <p className="break-all">Reference {order.paymentRef}</p>}
              {order.paymentProofUrl && <a href={order.paymentProofUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold underline underline-offset-4">See your payment proof</a>}
            </div>
            <p>Something wrong? Call <a href="tel:+923042454893" className="font-semibold underline">0304 2454893</a> and give order number {orderNumber(order.orderId)}.</p>
          </div>
        </div>
      </details>
    </article>
  );
}

export default function OrdersPage() {
  const state = useAccountData("/api/orders/getUserOrders", "/api/payments/getUserPayments");
  const [target, setTarget] = useState("");
  const orders = state.data?.[0].orders || [];
  const waiting = (state.data?.[1].payments || []).filter((payment) => !payment.order && payment.reviewStatus === "pending");

  const unreviewed = [...new Map(orders.filter((order) => order.status === "delivered").flatMap((order) => order.items).filter((item) => item.productId && !item.reviewed).map((item) => [item.productId, item])).values()].slice(0, 3);

  // A link from Payments opens the right order.
  useEffect(() => {
    if (!state.data) return;
    const id = window.location.hash.slice(1);
    setTarget(id);
    if (/^order-[a-f\d]+$/i.test(id)) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, [state.data]);

  return (
    <AccountPage title="Your orders" state={state}>
      <div className="flex flex-col gap-6">
        {waiting.map((payment) => (
          <div key={payment.paymentId} className="rounded-2xl bg-[#fff6d6] p-5 sm:p-7">
            <h2 className="text-2xl font-bold">{payment.method === "COD" ? "We'll call you to confirm your order" : "We're checking your payment"}</h2>
            {payment.method === "COD" ? <p className="mt-1">Your order of {rupees(payment.amount)} came in on {day(payment.createdAt)}. {COD_NOTE}</p> : <p className="mt-1">You sent {rupees(payment.amount)} on {day(payment.createdAt)}. Your order starts as soon as it's approved. <Link href="/components/customerComponents/payment" className="font-semibold underline underline-offset-4">See payment</Link></p>}
          </div>
        ))}
        {unreviewed.length > 0 && (
          <section className="rounded-2xl bg-[var(--surface-2)] p-5 sm:p-7">
            <h2 className="text-2xl font-bold">How is what you bought?</h2>
            <p className="mt-1">Your honest review helps other customers choose.</p>
            <ul className="mt-4 grid gap-3 md:grid-cols-3">
              {unreviewed.map((item) => (
                <li key={item.productId}><Link href={`/product/${item.productId}#reviews`} className="flex h-full items-center gap-4 rounded-xl bg-white p-3 hover:ring-2 hover:ring-[var(--ink)]">
                  <img src={thumb(item.photo || FALLBACK_IMAGE)} alt="" className="h-16 w-16 shrink-0 object-contain" />
                  <span className="min-w-0"><span className="block font-semibold [overflow-wrap:anywhere]">{item.productName}</span><span className="underline underline-offset-4">Write a review</span></span>
                </Link></li>
              ))}
            </ul>
          </section>
        )}
        {orders.map((order, index) => <Order key={order.orderId} order={order} open={target ? target === `order-${order.orderId}` : index === 0} />)}
        {!orders.length && !waiting.length && <EmptyState title="No orders yet" text="Your orders and where they are will show here." href={SHOP} action="Browse products" />}
      </div>
    </AccountPage>
  );
}
