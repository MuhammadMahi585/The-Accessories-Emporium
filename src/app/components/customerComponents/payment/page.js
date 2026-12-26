"use client";
import Link from "next/link";
import { FiCheckCircle, FiClock, FiXCircle } from "react-icons/fi";
import { methodName } from "@/app/lib/delivery";
import { rupees, SHOP } from "@/app/lib/format";
import AccountPage, { day, EmptyState, orderNumber, useAccountData } from "../../account/AccountPage";

const REVIEW = {
  approved: ["Approved", FiCheckCircle, "text-[#0a7a3f]"],
  rejected: ["Not accepted", FiXCircle, "text-[var(--sale)]"],
  pending: ["Being checked", FiClock, "text-[#8a5a00]"],
};

export default function PaymentsPage() {
  const state = useAccountData("/api/payments/getUserPayments");
  const payments = state.data?.[0].payments || [];

  return (
    <AccountPage title="Your payments" state={state}>
      {!payments.length ? <EmptyState title="No payments yet" text="When you check out, you can follow your payment here." href={SHOP} action="Browse products" /> : (
        <ul className="flex flex-col gap-5">
          {payments.map((payment) => {
            const [label, Icon, color] = REVIEW[payment.reviewStatus] || REVIEW.pending;
            const cash = payment.method === "COD";
            const { mobileNumber, bankName, accountNumber } = payment.gatewayDetails || {};
            const facts = [
              ["Payment", methodName(payment.method)],
              ["Sent on", day(payment.createdAt)],
              ["Reference", payment.paymentRef],
              ["Mobile number", mobileNumber],
              ["Bank", bankName],
              ["Account", accountNumber],
              [cash ? "Answered on" : "Checked on", payment.reviewedAt && day(payment.reviewedAt)],
            ].filter(([, value]) => value);
            return (
              <li key={payment.paymentId} className="rounded-2xl border border-[var(--line)] bg-white p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-2xl font-bold">{rupees(payment.amount)}</h2>
                  <p className={`flex items-center gap-2 text-lg font-bold ${color}`}><Icon aria-hidden="true" />{!cash ? label : payment.reviewStatus === "approved" ? (payment.status === "completed" ? "Paid" : "Confirmed, pay the rider") : payment.reviewStatus === "rejected" ? "Not accepted" : "Waiting for our call"}</p>
                </div>
                {payment.reviewNote && <p className="mt-4 rounded-xl bg-[var(--surface-2)] px-4 py-3">Note from the store: {payment.reviewNote}</p>}
                {payment.reviewStatus === "rejected" && <p className="mt-4">{cash ? "Order again" : "Send the payment again"} from your <Link href="/components/customerComponents/cart" className="font-semibold underline">cart</Link>, or call <a href="tel:+923042454893" className="font-semibold underline">0304 2454893</a>.</p>}
                <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
                  {facts.map(([name, value]) => <div key={name}><dt className="text-[15px] text-[var(--ink-soft)]">{name}</dt><dd className="break-words font-semibold">{value}</dd></div>)}
                </dl>
                <p className="mt-5 flex flex-wrap gap-x-7 gap-y-2 font-semibold">
                  {payment.order?.orderId && <Link href={`/components/customerComponents/order#order-${payment.order.orderId}`} className="underline underline-offset-4">Track order {orderNumber(payment.order.orderId)}</Link>}
                  {payment.paymentProofUrl && <a href={payment.paymentProofUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">See your payment proof</a>}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </AccountPage>
  );
}
