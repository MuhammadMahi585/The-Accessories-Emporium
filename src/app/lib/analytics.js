import { methodName } from "./delivery";

// All numbers on the admin analytics page. Sales are orders that were paid and not cancelled.
const DAY = 86400000;
export const RANGES = { "7d": ["7 days", 7], "30d": ["30 days", 30], "90d": ["90 days", 90], "12m": ["12 months", 365], all: ["All time", null] };

const startOfDay = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};
const addDays = (value, days) => {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
};
const sum = (list, pick) => list.reduce((total, item) => total + (Number(pick(item)) || 0), 0);
const units = (order) => sum(order.items || [], (item) => item.quantity);
const buyer = (order) => String(order.user?.id || order.user?.email || order.orderId);
const counted = (order) => order.status !== "cancelled";

// Percent change, or null when there is nothing to compare with.
export const change = (now, before) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);

export function buckets(from, to, days) {
  const list = [];
  if (days && days <= 31) {
    for (let at = startOfDay(from); at <= to; at = addDays(at, 1)) list.push({ from: at, to: addDays(at, 1), label: at.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) });
  } else if (days && days <= 92) {
    for (let at = startOfDay(from); at <= to; at = addDays(at, 7)) list.push({ from: at, to: addDays(at, 7), label: `Week of ${at.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`, short: at.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) });
  } else {
    for (let at = new Date(from.getFullYear(), from.getMonth(), 1); at <= to; at = new Date(at.getFullYear(), at.getMonth() + 1, 1)) {
      list.push({ from: at, to: new Date(at.getFullYear(), at.getMonth() + 1, 1), label: at.toLocaleDateString("en-GB", { month: "short", year: "numeric" }), short: at.toLocaleDateString("en-GB", { month: "short", year: "2-digit" }) });
    }
  }
  return list;
}

function rank(entries) {
  const groups = new Map();
  for (const { key, name, value, count } of entries) {
    const row = groups.get(key) || { key, name, value: 0, count: 0 };
    row.value += value || 0;
    row.count += count || 0;
    groups.set(key, row);
  }
  return [...groups.values()].sort((a, b) => b.value - a.value || b.count - a.count);
}

export function analyse({ orders = [], products = [], range = "30d", now = new Date() }) {
  const days = RANGES[range]?.[1] ?? null;
  const valid = orders.filter((order) => !Number.isNaN(new Date(order.createdAt).getTime()));
  const oldest = valid.reduce((first, order) => Math.min(first, new Date(order.createdAt).getTime()), now.getTime());
  const from = days ? addDays(startOfDay(now), -(days - 1)) : startOfDay(oldest);
  const between = (start, end) => valid.filter((order) => { const at = new Date(order.createdAt); return at >= start && at < end; });
  const end = new Date(now.getTime() + 1);
  const period = between(from, end);
  const sales = period.filter(counted);
  const before = days ? between(addDays(from, -days), from).filter(counted) : [];

  const totals = (list) => {
    const revenue = sum(list, (order) => order.totalAmount);
    return { revenue, orders: list.length, average: list.length ? revenue / list.length : 0, units: sum(list, units), customers: new Set(list.map(buyer)).size };
  };
  const current = totals(sales);
  const previous = days ? totals(before) : null;

  // Returning: bought in this period and had an order before their first one in it.
  const firstOrder = new Map();
  for (const order of valid.filter(counted)) {
    const at = new Date(order.createdAt).getTime();
    firstOrder.set(buyer(order), Math.min(at, firstOrder.get(buyer(order)) ?? Infinity));
  }
  const counts = {};
  for (const order of sales) counts[buyer(order)] = (counts[buyer(order)] || 0) + 1;
  const returning = Object.keys(counts).filter((id) => counts[id] > 1 || firstOrder.get(id) < from.getTime()).length;

  const trend = buckets(from, now, days).map((bucket) => {
    const list = sales.filter((order) => { const at = new Date(order.createdAt); return at >= bucket.from && at < bucket.to; });
    return { label: bucket.label, short: bucket.short || bucket.label, revenue: sum(list, (order) => order.totalAmount), orders: list.length };
  });

  const byId = new Map(products.map((product) => [String(product._id), product]));
  const lines = sales.flatMap((order) => (order.items || []).map((item) => ({ ...item, value: (item.price || 0) * (item.quantity || 0), product: byId.get(String(item.productId)) })));
  const topProducts = rank(lines.map((line) => ({ key: String(line.productId || line.productName), name: line.product?.name || line.productName || "Removed product", value: line.value, count: line.quantity })));
  const categories = rank(lines.map((line) => ({ key: line.product?.category || "", name: line.product?.category?.split("|")[0].trim() || "Removed products", value: line.value, count: line.quantity })));
  const cities = rank(sales.map((order) => { const city = (order.shippingAddress?.city || "").trim(); return { key: city.toLowerCase(), name: city || "Not given", value: order.totalAmount, count: 1 }; }));
  const methods = rank(sales.map((order) => ({ key: order.paymentMethod, name: methodName(order.paymentMethod), value: order.totalAmount, count: 1 })));
  const coupons = rank(sales.filter((order) => order.couponCode).map((order) => ({ key: order.couponCode, name: order.couponCode, value: order.couponDiscount, count: 1 })));

  const statuses = {};
  for (const order of period) statuses[order.status] = (statuses[order.status] || 0) + 1;

  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name, index) => ({ name, count: sales.filter((order) => (new Date(order.createdAt).getDay() + 6) % 7 === index).length }));

  // Stock always looks at the last 30 days, whatever period is chosen above.
  const recent = between(addDays(startOfDay(now), -29), end).filter(counted);
  const sold = new Map();
  for (const order of recent) for (const item of order.items || []) sold.set(String(item.productId), (sold.get(String(item.productId)) || 0) + (item.quantity || 0));
  const stock = products.map((product) => {
    const count = sold.get(String(product._id)) || 0;
    const left = Number(product.stock) || 0;
    return { id: String(product._id), name: product.name, stock: left, sold: count, daysLeft: count ? Math.floor(left / (count / 30)) : null, value: left * (Number(product.price) || 0) };
  });
  const restock = stock.filter((item) => item.stock <= 0 || item.stock <= 3 || (item.daysLeft !== null && item.daysLeft <= 14)).sort((a, b) => b.sold - a.sold || a.stock - b.stock);
  const idle = stock.filter((item) => item.stock > 0 && !item.sold).sort((a, b) => b.value - a.value);

  const late = valid.filter((order) => ["pending", "processing"].includes(order.status) && now - new Date(order.createdAt) > 2 * DAY);

  return { from, current, previous, returning, trend, topProducts, categories, cities, methods, coupons, statuses, weekdays, restock, idle, stockValue: sum(stock, (item) => item.value), late, cancelled: period.length - sales.length, periodOrders: period };
}

// Clean axis steps: 0, 5,000, 10,000 and so on.
export function ticks(max, whole = false) {
  if (!(max > 0)) return [0, whole ? 1 : 1000];
  const raw = max / 4;
  const unit = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 2.5, 5, 10].map((size) => size * unit).find((size) => size >= raw);
  if (whole) step = Math.max(1, Math.ceil(step));
  const list = [];
  for (let at = 0; at < max + step; at += step) list.push(at);
  return list;
}

const cell = (value) => {
  let text = String(value ?? "");
  // A name that starts like a formula would run when the file opens in Excel.
  if (typeof value !== "number" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function ordersCsv(orders) {
  const rows = [["Order", "Date", "Customer", "Email", "City", "Status", "Payment", "Code", "Code discount", "Total", "Delivery charge", "Items"]];
  for (const order of orders) {
    rows.push([order.orderId, new Date(order.createdAt).toISOString().slice(0, 10), order.user?.name, order.user?.email, order.shippingAddress?.city, order.status, order.paymentMethod, order.couponCode, order.couponDiscount || 0, order.totalAmount || 0, order.deliveryCharge ?? "", (order.items || []).map((item) => `${item.quantity} x ${item.productName}`).join("; ")]);
  }
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}
