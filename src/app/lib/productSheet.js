import { alreadySold, READY_PRODUCTS } from "./readyProducts";
import { STORE, STORE_NAME } from "./store";

export const MAX_ROWS = 500;
const plain = (value) => String(value ?? "").toLowerCase().replace(/[^\p{L}\d]/gu, "");
const cellText = (value) => (value === null || value === undefined ? "" : value instanceof Date ? "" : String(value).replace(/\s+/g, " ").trim());

// Headings that shops commonly use. The first pattern that fits a column wins.
const COLUMNS = {
  id: [/^product ?id$|^id$/],
  photo: [/photo|image|picture/],
  description: [/description|details/],
  category: [/category|^type$/],
  stock: [/quantity|qty|stock|pieces|pcs|units/],
  price: [/(sale|selling|retail).*(price|rate)/, /price/, /^rate|^amount|^mrp|^rs\.?$|^cost/],
  name: [/product ?name|item ?name/, /^name|^product|^item|^title|^model/],
};

function findColumns(row) {
  const heads = row.map((cell) => cellText(cell).toLowerCase());
  const found = {};
  const taken = new Set();
  for (const [field, patterns] of Object.entries(COLUMNS)) {
    for (const pattern of patterns) {
      const at = heads.findIndex((head, index) => head.length < 40 && !taken.has(index) && pattern.test(head));
      if (at < 0) continue;
      found[field] = at;
      taken.add(at);
      break;
    }
  }
  return found;
}

// "Rs. 5,500/-" is 5500. Null means empty, NaN means it can't be read.
export function amount(value) {
  if (typeof value === "number") return value;
  const text = cellText(value).toLowerCase();
  if (!text) return null;
  const digits = text.replace(/^(rs\.?|pkr)\s*/, "").replace(/\s*(\/-|\/=|rs\.?|pkr|pcs|pieces)$/, "").replace(/,/g, "").trim();
  return /^\d+(\.\d+)?$/.test(digits) ? Number(digits) : NaN;
}

const KINDS = [
  [/mouse ?pad|stand|hub|cable|webcam|adapter|charger|bag/i, "Peripherals / Misc"], [/keyboard|\bcombo\b/i, "Keyboard"], [/\bmouse\b|\bmice\b/i, "Mouse"], [/head(set|phone)|ear(phone|bud)|airpods|\bmic(rophone)?\b/i, "Headsets | Headphones | Mic"],
  [/memory card|micro ?sd|sd card/i, "Memory Cards"], [/\busb\b.*\b\d+ ?(gb|tb)\b|flash|pen ?drive|\bdt[a-z]*\b.*gb/i, "USB Flash Drives"], [/\bssd\b|nvme/i, "Solid-State Drives (SSD)"], [/hard ?d(rive|isk)|\bhdd\b/i, "Hard Drives"], [/speaker/i, "Speakers"],
  [/router|wi-?fi|switch|ethernet/i, "Network Products"], [/\bram\b|ddr\d/i, "Memory Module / RAM"], [/monitor|\blcd\b|\bled\b/i, "LCD/LED Monitors"], [/printer/i, "Printers"], [/laptop|notebook/i, "Laptops"],
];
export function guessCategory(name, existing) {
  const kind = KINDS.find(([pattern]) => pattern.test(name))?.[1] || "Other";
  return existing.find((item) => plain(item) === plain(kind)) || kind;
}

// Compares a sheet with the shop. Nothing is saved here.
export function readSheetRows(rows, products) {
  const head = rows.slice(0, 15).findIndex((row) => {
    const found = findColumns(row);
    return (found.name !== undefined || found.id !== undefined) && (found.price !== undefined || found.stock !== undefined);
  });
  if (head < 0) throw new Error("The headings were not found. The first row needs Product name, Price and Quantity.");
  const at = findColumns(rows[head]);
  const body = rows.slice(head + 1).map((row, index) => ({ row, line: head + index + 2 })).filter(({ row }) => row.some((cell) => cellText(cell)));
  if (!body.length) throw new Error("There are no products under the headings.");
  if (body.length > MAX_ROWS) throw new Error(`Use up to ${MAX_ROWS} products in one file. This one has ${body.length}.`);

  const existing = [...new Set(products.map((item) => item.category))];
  const result = { added: [], changed: [], same: 0, problems: [] };
  const seen = new Map();
  for (const { row, line } of body) {
    const get = (field) => (at[field] === undefined ? null : row[at[field]]);
    const name = cellText(get("name")).slice(0, 160);
    const price = amount(get("price"));
    const stock = amount(get("stock"));
    const problem = (message) => result.problems.push({ line, name, message });
    const id = cellText(get("id"));
    const byId = id && products.find((item) => String(item._id) === id);
    const byName = byId ? [] : products.filter((item) => plain(item.name) === plain(name));

    if (!name && !byId) { problem("The name is missing."); continue; }
    if (!byId && byName.length > 1) { problem("The shop has more than one product with this name. Download the list and keep its Product ID column."); continue; }
    const product = byId || byName[0];
    const key = product ? String(product._id) : plain(name);
    if (seen.has(key)) { problem(`This product is already on row ${seen.get(key)}.`); continue; }
    if (Number.isNaN(price) || price === 0 || price < 0 || price > 1e9) { problem("The price is not a number above 0."); continue; }
    if (Number.isNaN(stock) || stock < 0 || stock > 1e9 || (stock !== null && !Number.isInteger(stock))) { problem("The quantity is not a whole number."); continue; }
    seen.set(key, line);

    if (product) {
      const change = {};
      if (price !== null && price !== product.price) change.price = price;
      if (stock !== null && stock !== product.stock) change.stock = stock;
      if (Object.keys(change).length) result.changed.push({ product, line, change });
      else result.same += 1;
      continue;
    }
    if (price === null || stock === null) { problem(`Type the ${price === null ? "price" : "quantity"} for a new product.`); continue; }
    const ready = READY_PRODUCTS.find((item) => alreadySold(item, [{ name }]));
    const link = cellText(get("photo"));
    const typedCategory = cellText(get("category")).slice(0, 60);
    result.added.push({
      line, name, price, stock,
      category: typedCategory ? existing.find((item) => item.toLowerCase() === typedCategory.toLowerCase()) || typedCategory : ready?.category || guessCategory(name, existing),
      description: cellText(get("description")).slice(0, 5000) || ready?.description || `${name}. Call ${STORE_NAME} on ${STORE.phone} to ask about its features.`,
      features: ready?.features || [],
      photos: /^https:\/\/\S+$/.test(link) ? [link] : ready?.photos || [],
    });
  }
  return result;
}

const bold = (value) => ({ value, fontWeight: "bold", backgroundColor: "#FFD21F" });
const LIST = [["Product name", 52], ["Category", 28], ["Price (Rs.)", 14], ["Quantity", 12], ["Product ID", 28]];
const BLANK = [["Product name", 52], ["Price (Rs.)", 14], ["Quantity", 12], ["Category", 28], ["Description", 50], ["Photo link", 40]];
const sheet = (columns, rows) => ({ data: [columns.map(([title]) => bold(title)), ...rows], options: { columns: columns.map(([, width]) => ({ width })), stickyRowsCount: 1, sheet: "Products" } });

export const listSheet = (products) =>
  sheet(LIST, [...products].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)).map((item) => [
    { type: String, value: item.name }, { type: String, value: item.category }, { type: Number, value: item.price, format: "#,##0" }, { type: Number, value: item.stock }, { type: String, value: String(item._id) },
  ]));
export const blankSheet = () => sheet(BLANK, []);
