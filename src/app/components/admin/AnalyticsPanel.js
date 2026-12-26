"use client";
import { useMemo, useState } from "react";
import { FiAlertCircle, FiCheckCircle, FiClock, FiDownload, FiPackage, FiTruck, FiXCircle } from "react-icons/fi";
import { analyse, change, ordersCsv, RANGES } from "@/app/lib/analytics";
import { modelFor, photoOf, rupees, toneFor } from "@/app/lib/format";
import Scene3D from "../store/Scene3D";
import { Bars, Card, Empty, Tile, Trend } from "./charts";

const countOrders = (value) => `${value} ${value === 1 ? "order" : "orders"}`;
const STATUS = {
  delivered: ["Delivered", "#0a7a3f", FiCheckCircle],
  shipped: ["Shipped", "#2b6be0", FiTruck],
  processing: ["Processing", "#8a8a86", FiPackage],
  pending: ["Pending", "#c98500", FiClock],
  cancelled: ["Cancelled", "#c4161c", FiXCircle],
};

export default function AnalyticsPanel({ orders, products, pendingPayments = [], failed, onRetry, onOpen }) {
  const [range, setRange] = useState("30d");
  const [metric, setMetric] = useState("revenue");
  const [table, setTable] = useState(false);
  const data = useMemo(() => analyse({ orders: orders || [], products: products || [], range }), [orders, products, range]);
  const { current, previous } = data;
  const compare = RANGES[range][0];
  const gain = previous ? change(current.revenue, previous.revenue) : null;
  // The 3D model beside the total is the product that earned the most.
  const star = products?.find((item) => String(item._id) === data.topProducts[0]?.key);
  const starModel = star && modelFor(star.category);

  if (failed) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center">
        <p role="alert" className="text-lg font-bold">The sales figures didn't load.</p>
        <button type="button" onClick={onRetry} className="brand-button mt-4 h-11 rounded-md px-6 font-semibold">Try again</button>
      </div>
    );
  }
  if (!orders || !products) return <p role="status" className="bg-white rounded-2xl p-10 text-center">Loading sales figures</p>;

  const download = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff", ordersCsv(data.periodOrders)], { type: "text/csv;charset=utf-8" }));
    link.download = `orders-${range}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const soldOut = data.restock.filter((item) => item.stock <= 0).length;
  const low = data.restock.length - soldOut;
  const tasks = [
    [pendingPayments.length, `${pendingPayments.length} ${pendingPayments.length === 1 ? "new order is" : "new orders are"} waiting for you to check`, "orders"],
    [data.late.length, `${data.late.length} ${data.late.length === 1 ? "order has" : "orders have"} waited more than 2 days to ship`, "orders"],
    [soldOut, `${soldOut} ${soldOut === 1 ? "product is" : "products are"} out of stock`, "products"],
    [low, `${low} ${low === 1 ? "product is" : "products are"} running low`, "products"],
  ].filter(([count]) => count);
  const statusRows = Object.entries(STATUS).map(([key, [name, color, Icon]]) => ({ key, name, color, Icon, count: data.statuses[key] || 0 }));
  const statusTotal = statusRows.reduce((total, row) => total + row.count, 0);
  const bestDay = Math.max(...data.weekdays.map((day) => day.count));
  const button = (active) => `h-10 whitespace-nowrap rounded-full px-4 font-semibold ${active ? "bg-[var(--ink)] text-white" : "hover:bg-[var(--line)]"}`;
  const cell = "border-b border-[var(--line)] py-2.5 pr-4 text-left";

  return (
    <div className="flex flex-col gap-6">
      <section className="admin-hero relative overflow-hidden rounded-3xl text-white" style={{ "--tone": star ? toneFor(star.category) : "#ffd21f" }}>
        <div className="grid items-center md:grid-cols-[1.2fr_1fr]">
          <div className="relative z-[1] p-5 sm:p-9">
            <div role="group" aria-label="Period" className="no-scrollbar flex w-fit max-w-full overflow-x-auto rounded-full bg-white/10 p-1">
              {Object.entries(RANGES).map(([key, [label]]) => <button key={key} type="button" aria-pressed={range === key} onClick={() => setRange(key)} className={`h-10 shrink-0 whitespace-nowrap rounded-full px-4 font-semibold ${range === key ? "bg-[var(--sun)] text-[#111]" : "hover:bg-white/15"}`}>{label}</button>)}
            </div>
            <h2 className="mt-9 text-lg font-semibold text-white/85">{range === "all" ? "Sales since you opened" : `Sales in the last ${compare}`}</h2>
            <p className="display mt-1 break-words text-[2.7rem] leading-none sm:text-6xl xl:text-7xl">{rupees(current.revenue)}</p>
            {previous && <p className="mt-4 text-lg text-white/85">{gain === null ? `No sales in the ${compare} before` : gain === 0 ? `Same as the ${compare} before` : <><strong className="text-white">{Math.abs(gain)}% {gain > 0 ? "more" : "less"}</strong> than the {compare} before</>}</p>}
            <button type="button" onClick={download} disabled={!data.periodOrders.length} className="mt-8 flex h-12 items-center gap-2 rounded-full bg-white px-6 font-bold text-[#111] hover:bg-[var(--sun)] disabled:bg-white/20 disabled:text-white/70"><FiDownload />Download for Excel</button>
          </div>
          {star ? (
            <div className="relative max-md:-mt-6">
              <Scene3D key={star._id} kind={starModel || "box"} box={starModel ? {} : { photo: photoOf(star), name: star.name, tone: toneFor(star.category) }} label={`3D view of your best seller, ${star.name}. Drag to turn it.`} className="h-64 md:h-[360px]" />
              <p className="pointer-events-none px-6 pb-6 text-center md:absolute md:inset-x-0 md:bottom-0">Best seller: <strong>{star.name}</strong>, {data.topProducts[0].count} sold</p>
            </div>
          ) : <Scene3D kind={["ssd", "headset", "usb"]} label="3D models of what you sell. Drag to turn them." className="h-64 md:h-[360px]" />}
        </div>
      </section>

      {tasks.length > 0 && (
        <section className="rounded-2xl bg-[var(--sun)] p-5 sm:p-6">
          <h3 className="flex items-center gap-2 text-lg font-bold"><FiAlertCircle />Needs your attention</h3>
          <ul className="mt-2 flex flex-col">
            {tasks.map(([, text, tab]) => (
              <li key={text} className="flex flex-wrap items-center justify-between gap-x-4 border-t border-black/10 py-1 first:border-0">
                <span>{text}</span>
                <button type="button" onClick={() => onOpen(tab)} className="h-10 font-semibold underline underline-offset-4">{tab === "orders" ? "Open orders" : "Open products"}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Tile label="Orders" value={current.orders.toLocaleString("en-US")} now={current.orders} before={previous?.orders} compare={compare} />
        <Tile label="Average order" value={rupees(current.average)} now={current.average} before={previous?.average} compare={compare} />
        <Tile label="Items sold" value={current.units.toLocaleString("en-US")} now={current.units} before={previous?.units} compare={compare} />
      </div>

      <Card
        title={metric === "revenue" ? "Sales over time" : "Orders over time"}
        note="Paid orders, without cancelled ones"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Show" className="flex rounded-full bg-[var(--surface-2)] p-1">
              {[["revenue", "Sales"], ["orders", "Orders"]].map(([key, label]) => <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)} className={button(metric === key)}>{label}</button>)}
            </div>
            <button type="button" aria-pressed={table} onClick={() => setTable(!table)} className="h-10 px-2 font-semibold underline underline-offset-4">{table ? "Show chart" : "Show table"}</button>
          </div>
        }
      >
        {!current.orders ? <Empty>No orders in this period.</Empty> : table ? (
          <div className="max-h-80 overflow-auto">
            <table className="w-full text-[15px]">
              <thead><tr>{["Date", "Sales", "Orders"].map((name) => <th key={name} className={`${cell} font-semibold`}>{name}</th>)}</tr></thead>
              <tbody>{data.trend.map((row) => <tr key={row.label}><td className={cell}>{row.label}</td><td className={cell}>{rupees(row.revenue)}</td><td className={cell}>{row.orders}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <Trend data={data.trend} metric={metric} whole={metric === "orders"} name={metric === "revenue" ? "Sales" : "Orders"} show={metric === "revenue" ? rupees : countOrders} more={(point) => (metric === "revenue" ? countOrders(point.orders) : rupees(point.revenue))} />}
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Best sellers" note="By sales value">
          {data.topProducts.length ? <Bars rows={data.topProducts} note={(row) => `${row.count} sold`} /> : <Empty>Your best sellers will show here after the first order.</Empty>}
        </Card>
        <Card title="Sales by category">
          {data.categories.length ? <Bars rows={data.categories} note={(row) => `${row.count} sold`} /> : <Empty>No sales in this period.</Empty>}
        </Card>

        <Card title="Order status" note={statusTotal ? `${statusTotal} ${statusTotal === 1 ? "order" : "orders"} in this period` : undefined}>
          {statusTotal ? (
            <>
              <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
                {statusRows.filter((row) => row.count).map((row) => <div key={row.key} style={{ flex: row.count, background: row.color }} />)}
              </div>
              <ul className="mt-4">
                {statusRows.map((row) => (
                  <li key={row.key} className="flex items-center gap-3 border-b border-[var(--line)] py-2.5 last:border-0">
                    <row.Icon style={{ color: row.color }} aria-hidden="true" />{row.name}
                    <span className="ml-auto font-semibold">{row.count}</span>
                    <span className="w-12 text-right text-[var(--ink-soft)]">{Math.round((row.count / statusTotal) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : <Empty>No orders in this period.</Empty>}
        </Card>
        <Card title="Customers" note={current.customers ? `${current.customers} ${current.customers === 1 ? "person" : "people"} bought in this period` : undefined}>
          {current.customers ? (
            <>
              <dl className="mb-6 grid grid-cols-2 gap-4">
                <div><dt className="text-[15px] text-[var(--ink-soft)]">New</dt><dd className="text-2xl font-bold">{current.customers - data.returning}</dd></div>
                <div><dt className="text-[15px] text-[var(--ink-soft)]">Came back</dt><dd className="text-2xl font-bold">{data.returning}</dd></div>
              </dl>
              <p className="mb-3 font-semibold">Where they live</p>
              <Bars rows={data.cities} value={(row) => row.count} show={(count) => `${count} ${count === 1 ? "order" : "orders"}`} limit={4} />
            </>
          ) : <Empty>No customers in this period.</Empty>}
        </Card>

        <Card title="Restock soon" note="Based on the last 30 days of sales">
          {data.restock.length ? (
            <div className="max-h-96 overflow-auto" tabIndex={0} role="region" aria-label="Restock soon">
              <table className="w-full text-[15px]">
                <thead><tr>{["Product", "Left", "Sold", "Lasts"].map((name) => <th key={name} className={`${cell} font-semibold`}>{name}</th>)}</tr></thead>
                <tbody>
                  {data.restock.map((item) => (
                    <tr key={item.id}>
                      <td className={`${cell} [overflow-wrap:anywhere]`}>{item.name}</td>
                      <td className={`${cell} ${item.stock <= 0 ? "font-bold text-[var(--sale)]" : ""}`}>{item.stock <= 0 ? "None" : item.stock}</td>
                      <td className={cell}>{item.sold}</td>
                      <td className={`${cell} whitespace-nowrap`}>{item.stock <= 0 ? "Sold out" : item.daysLeft === null ? "No sales" : item.daysLeft < 1 ? "Under a day" : `${item.daysLeft} ${item.daysLeft === 1 ? "day" : "days"}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty>Nothing needs restocking.</Empty>}
        </Card>
        <Card title="Not selling" note={`In stock, with no sale in 30 days. All your stock is worth ${rupees(data.stockValue)}.`}>
          {data.idle.length ? <Bars rows={data.idle.map((item) => ({ ...item, key: item.id }))} note={(row) => `${row.stock} in stock. Try a discount.`} limit={5} /> : <Empty>Everything in stock sold at least once.</Empty>}
        </Card>

        <Card title="Busiest days" note="Orders by day of the week">
          {bestDay ? (
            <div className="flex h-44 items-end gap-2">
              {data.weekdays.map((day) => (
                <div key={day.name} title={`${day.name}: ${day.count}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5 text-[14px]">
                  <span className="font-semibold">{day.count || ""}</span>
                  <div className="w-6 max-w-full rounded-t bg-[var(--ink)]" style={{ height: `${(day.count / bestDay) * 72}%` }} />
                  <span className="text-[var(--ink-soft)]">{day.name}</span>
                </div>
              ))}
            </div>
          ) : <Empty>No orders in this period.</Empty>}
        </Card>
        <Card title="Payments and codes">
          {data.methods.length ? <Bars rows={data.methods} note={(row) => `${row.count} ${row.count === 1 ? "order" : "orders"}`} /> : <Empty>No payments in this period.</Empty>}
          {data.coupons.length > 0 && (
            <>
              <p className="mb-2 mt-6 font-semibold">Coupon codes used</p>
              <ul>{data.coupons.map((row) => <li key={row.key} className="flex justify-between gap-4 border-b border-[var(--line)] py-2.5 last:border-0"><span>{row.name}, {row.count} {row.count === 1 ? "order" : "orders"}</span><span className="font-semibold">{rupees(row.value)} off</span></li>)}</ul>
            </>
          )}
        </Card>
      </div>
      <details className="rounded-2xl bg-white">
        <summary className="flex min-h-16 cursor-pointer items-center px-6 text-lg font-bold">Power BI report</summary>
        <iframe title="Power BI report" loading="lazy" src="https://app.powerbi.com/reportEmbed?reportId=fbaeecf2-8bb6-4cb2-824e-c1412b5752c7&autoAuth=true&ctid=1511ab2e-502b-4e2d-bd68-f679f549b5a2" allowFullScreen className="h-[70vh] min-h-[420px] w-full rounded-b-2xl" />
      </details>
    </div>
  );
}
