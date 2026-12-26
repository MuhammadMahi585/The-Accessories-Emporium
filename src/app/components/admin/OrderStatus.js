"use client";
import { useState } from "react";
import axios from "axios";
import { ORDER_STATUSES } from "@/app/lib/store";

// Status, courier and tracking number for one order. The customer sees them on the tracking page.
export default function OrderStatus({ order, onSaved }) {
  const [status, setStatus] = useState(order.status);
  const [courier, setCourier] = useState(order.courier || "");
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || "");
  const [charge, setCharge] = useState(order.deliveryCharge ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const changed = status !== order.status || courier !== (order.courier || "") || trackingNumber !== (order.trackingNumber || "") || String(charge) !== String(order.deliveryCharge ?? "");
  const field = "h-11 w-full rounded-md border border-[#8a8a86] bg-white px-3";

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await axios.put("/api/orders/setOrderStatus", { orderId: order.orderId, status, courier, trackingNumber, deliveryCharge: charge });
      setMessage("Saved. The customer can see it now.");
      await onSaved();
    } catch (problem) {
      setMessage(problem.response?.data?.message || "That didn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="mb-4 rounded-lg bg-[var(--surface-2)] p-4">
      <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <label className="flex flex-col gap-1 text-[15px] font-medium">Status
          <select value={status} onChange={(event) => setStatus(event.target.value)} className={`${field} capitalize`}>{ORDER_STATUSES.map((name) => <option key={name} value={name}>{name}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1 text-[15px] font-medium">Courier<input value={courier} maxLength={60} onChange={(event) => setCourier(event.target.value)} placeholder="For example TCS or Leopards" className={field} /></label>
        <label className="flex flex-col gap-1 text-[15px] font-medium">Tracking number<input value={trackingNumber} maxLength={60} onChange={(event) => setTrackingNumber(event.target.value)} className={field} /></label>
        <label className="flex flex-col gap-1 text-[15px] font-medium">Delivery charge in Rs.<input type="number" inputMode="numeric" min="0" max="50000" step="1" value={charge} onChange={(event) => setCharge(event.target.value)} className={field} /></label>
        <button type="submit" disabled={!changed || saving} className="brand-button h-11 rounded-md px-6 font-semibold disabled:bg-[#8a8a86]">{saving ? "Saving" : "Save"}</button>
      </div>
      {status === "cancelled" && order.status !== "cancelled" && <p className="mt-2 text-[15px]">Cancelling puts the items back in stock. {order.paymentMethod !== "COD" && " It does not refund the customer."}</p>}
      {order.paymentMethod === "COD" && status === "delivered" && order.status !== "delivered" && <p className="mt-2 text-[15px]">This also marks the cash as received.</p>}
      {message && <p role="status" className="mt-2 text-[15px] font-semibold">{message}</p>}
    </form>
  );
}
