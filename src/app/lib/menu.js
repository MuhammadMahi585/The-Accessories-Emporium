// Makers found in product names. Only the ones the shop really sells are shown.
const BRANDS = [
  ["Kingston", /\bkingstone?\b/i], ["SanDisk", /\bsan ?disk\b/i], ["HyperX", /\bhyper ?x\b/i], ["Samsung", /\bsamsung\b/i], ["Bloody", /\bbloody\b/i], ["Logitech", /\blogitech\b/i], ["Transcend", /\btranscend\b/i],
  ["WD", /\bwd\b|western digital/i], ["Seagate", /\bseagate\b/i], ["Crucial", /\bcrucial\b/i], ["Lexar", /\blexar\b/i], ["ADATA", /\badata\b/i], ["Toshiba", /\btoshiba\b/i], ["HP", /\bhp\b/i], ["Dell", /\bdell\b/i], ["Lenovo", /\blenovo\b/i],
  ["ASUS", /\basus\b/i], ["Acer", /\bacer\b/i], ["MSI", /\bmsi\b/i], ["Apple", /\bapple\b|\bmacbook\b/i], ["Razer", /\brazer\b/i], ["Redragon", /\bredragon\b/i], ["Corsair", /\bcorsair\b/i], ["SteelSeries", /\bsteel ?series\b/i],
  ["A4Tech", /\ba4 ?tech\b/i], ["JBL", /\bjbl\b/i], ["Sony", /\bsony\b/i], ["Anker", /\banker\b/i], ["TP-Link", /\btp-? ?link\b/i], ["Tenda", /\btenda\b/i], ["Canon", /\bcanon\b/i], ["Epson", /\bepson\b/i], ["Intel", /\bintel\b/i], ["AMD", /\bamd\b/i],
];
export const brandOf = (name = "") => BRANDS.find(([, pattern]) => pattern.test(name))?.[0] || "";

const countBrands = (items) => {
  const found = new Map();
  for (const item of items) {
    const brand = brandOf(item.name);
    if (brand) found.set(brand, (found.get(brand) || 0) + 1);
  }
  return [...found].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};
// Deals first, then what is in stock.
const best = (items) => [...items].sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || b.offPercent - a.offPercent);

// The "All categories" menu: every category with its brands and products. The first entry is the whole shop.
export function menuView(products) {
  const groups = new Map();
  for (const item of products || []) groups.set(item.category, [...(groups.get(item.category) || []), item]);
  const entry = (name, items) => ({ name, count: items.length, brands: countBrands(items), products: best(items) });
  const categories = [...groups].map(([name, items]) => entry(name, items)).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  // The whole shop shows one product from each category in turn.
  const mixed = [];
  for (let turn = 0; turn < 6; turn += 1) for (const group of categories) if (group.products[turn]) mixed.push(group.products[turn]);
  return categories.length ? [{ ...entry("", products), products: mixed }, ...categories] : [];
}
