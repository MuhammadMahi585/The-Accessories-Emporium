// All numbers on the admin visitors page.
import { buckets, RANGES } from "./analytics";
import { CHANNELS, READERS } from "./sources";

// Days follow Pakistan time, wherever the server stands.
const local = (value) => {
  const date = new Date(value);
  return new Date(date.getTime() + (300 + date.getTimezoneOffset()) * 60000);
};
const sum = (list, pick) => list.reduce((total, item) => total + (Number(pick(item)) || 0), 0);
const share = (list, pick) => (list.length ? sum(list, pick) / list.length : 0);
const group = (list, key) => {
  const groups = new Map();
  for (const item of list) {
    const name = key(item);
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(item);
  }
  return groups;
};
const count = (list, key) => [...group(list, key)].map(([name, items]) => ({ key: name, name, count: items.length })).sort((a, b) => b.count - a.count);

export function periodStart(range, now = new Date(), periods = 1) {
  const days = RANGES[range]?.[1];
  if (!days) return null;
  const day = local(now);
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() - (days * periods - 1));
  return new Date(day.getTime() - (300 + day.getTimezoneOffset()) * 60000);
}

// visits: this period and the one before. accountVisits: every visit by someone signed in.
export function summarise({ visits = [], accountVisits = [], users = [], orders = [], reads = [], range = "30d", since = null, now = new Date() }) {
  const days = RANGES[range]?.[1] ?? null;
  const oldest = visits.reduce((first, visit) => Math.min(first, new Date(visit.startedAt)), now.getTime());
  const from = periodStart(range, now) || new Date(oldest);
  const inside = (value) => new Date(value) >= from;
  const current = visits.filter((visit) => inside(visit.startedAt));
  // Only compared when the whole earlier period was counted.
  const compared = days && since && new Date(since) <= periodStart(range, now, 2);
  const earlier = compared ? visits.filter((visit) => !inside(visit.startedAt)) : null;

  const totals = (list) => ({
    visitors: new Set(list.map((visit) => visit.visitor)).size,
    visits: list.length,
    seconds: share(list, (visit) => visit.seconds),
    pages: share(list, (visit) => visit.pages.length),
  });

  const start = local(from);
  const trend = buckets(start, local(now), days).map((bucket) => {
    const list = current.filter((visit) => { const at = local(visit.startedAt); return at >= bucket.from && at < bucket.to; });
    return { label: bucket.label, short: bucket.short || bucket.label, visitors: new Set(list.map((visit) => visit.visitor)).size, visits: list.length };
  });

  const byUser = group([...accountVisits].sort((a, b) => new Date(a.startedAt) - new Date(b.startedAt)), (visit) => String(visit.user));
  const joined = users.filter((user) => inside(user.createdAt));
  // An account belongs to the visit it was made in; an order to the last place that sent the customer.
  const credit = new Map();
  const give = (visit, change) => {
    if (!visit) return;
    const row = credit.get(visit.source) || { accounts: 0, orders: 0, sales: 0 };
    for (const [key, value] of Object.entries(change)) row[key] += value;
    credit.set(visit.source, row);
  };
  for (const user of joined) give(byUser.get(String(user._id))?.[0], { accounts: 1 });
  for (const order of orders) {
    if (order.status === "cancelled" || !inside(order.createdAt)) continue;
    const before = (byUser.get(String(order.user)) || []).filter((visit) => new Date(visit.startedAt) <= new Date(order.createdAt));
    give(before.findLast((visit) => visit.channel !== "direct") || before.at(-1), { orders: 1, sales: order.totalAmount || 0 });
  }
  const groups = group(current, (visit) => visit.source);
  // A source that only led to an order in this period still gets its line.
  for (const name of credit.keys()) if (!groups.has(name)) groups.set(name, []);
  const channelOf = new Map([...accountVisits, ...visits].map((visit) => [visit.source, visit.channel]));
  const sources = [...groups]
    .map(([name, list]) => ({ key: name, name, channel: channelOf.get(name), type: CHANNELS[channelOf.get(name)] || "", visits: list.length, seconds: share(list, (visit) => visit.seconds), accounts: 0, orders: 0, sales: 0, ...credit.get(name) }))
    .sort((a, b) => b.visits - a.visits || b.sales - a.sales);
  const channel = (list, name) => list && list.filter((visit) => visit.channel === name).length;

  const views = current.flatMap((visit) => visit.pages);
  const landings = count(current, (visit) => visit.pages[0]?.path);
  const pages = [...group(views, (page) => page.path)]
    .map(([path, list]) => ({ key: path, path, count: list.length, seconds: share(list, (page) => page.seconds), first: landings.find((row) => row.key === path)?.count || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 30);

  const orderCount = group(orders.filter((order) => order.status !== "cancelled"), (order) => String(order.user));
  const accounts = users
    .map((user) => {
      const list = byUser.get(String(user._id)) || [];
      return { id: String(user._id), name: user.name, email: user.email, joined: user.createdAt, source: list[0]?.source || "", visits: list.length, seconds: sum(list, (visit) => visit.seconds), last: list.at(-1)?.lastAt || null, orders: orderCount.get(String(user._id))?.length || 0 };
    })
    .sort((a, b) => new Date(b.joined) - new Date(a.joined));

  const seen = group(reads.filter((read) => inside(`${read.day}T23:59:59+05:00`)), (read) => read.reader);
  const readers = READERS.map(([name, kind, about]) => {
    const list = seen.get(name) || [];
    return { key: name, name, kind, about, count: sum(list, (read) => read.count), last: list.map((read) => read.lastAt).sort((a, b) => new Date(b) - new Date(a))[0] || null };
  }).filter((row) => row.count).sort((a, b) => b.count - a.count);

  return {
    current: { ...totals(current), accounts: joined.length },
    previous: days && { ...(earlier && totals(earlier)), accounts: users.filter((user) => !inside(user.createdAt) && new Date(user.createdAt) >= periodStart(range, now, 2)).length },
    live: new Set(visits.filter((visit) => now - new Date(visit.lastAt) < 5 * 60000).map((visit) => visit.visitor)).size,
    search: { now: channel(current, "search"), before: channel(earlier, "search") },
    ai: { now: channel(current, "ai"), before: channel(earlier, "ai") },
    returning: new Set(current.filter((visit) => !visit.isNewVisitor).map((visit) => visit.visitor)).size,
    trend, sources, pages, accounts, readers,
    devices: count(current, (visit) => visit.device || "Unknown"),
    cities: count(current.filter((visit) => visit.city || visit.country), (visit) => [visit.city, visit.country].filter(Boolean).join(", ")),
  };
}

export const duration = (seconds) => {
  const all = Math.round(seconds || 0);
  if (all < 60) return `${all} s`;
  const minutes = Math.floor(all / 60);
  if (minutes < 60) return all % 60 ? `${minutes} min ${all % 60} s` : `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};
