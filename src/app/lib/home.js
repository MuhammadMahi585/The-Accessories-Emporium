import { photoOf } from "./format";

// Everything the home page shows, worked out from the shop's own products.
export function homeView(products, recent = []) {
  const list = products || [];
  const available = list.filter((item) => item.stock > 0);
  // Items in stock lead; sold-out ones only fill up what is left.
  const ordered = [...available, ...list.filter((item) => !(item.stock > 0))];

  const groups = new Map();
  for (const item of ordered) groups.set(item.category, [...(groups.get(item.category) || []), item]);
  // from is the lowest price in stock, or Infinity when everything is sold out.
  const categories = [...groups].map(([name, items]) => ({ name, items, photo: photoOf(items[0]), count: items.length, from: Math.min(...items.filter((item) => item.stock > 0).map((item) => item.salePrice)) })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  // A new arrivals row only makes sense when it leaves something out.
  const fresh = available.length > 5 ? [...available].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, Math.min(12, available.length - 1)) : [];

  // One from each category in turn, so the grid is a mix instead of twelve memory sticks.
  const mixed = [];
  for (let turn = 0; mixed.length < ordered.length; turn += 1) for (const group of categories) if (group.items[turn]) mixed.push(group.items[turn]);

  // Discounted products open the grid.
  mixed.sort((a, b) => Number(b.offPercent > 0 && b.stock > 0) - Number(a.offPercent > 0 && a.stock > 0));

  return {
    categories, fresh, mixed,
    deals: available.filter((item) => item.offPercent > 0).sort((a, b) => b.offPercent - a.offPercent).slice(0, 12),
    seen: recent.map((id) => list.find((item) => item._id === id)).filter(Boolean),
  };
}
// The deal that ends first sets the clock.
export const dealsEnd = (deals, now = Date.now()) => deals.map((item) => item.offerEndsAt).filter((end) => end && new Date(end) > now).sort((a, b) => new Date(a) - new Date(b))[0] || null;
