import { shortCategory } from "./format";
import { brandOf } from "./menu";

const plain = (text = "") => String(text).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
const split = (text) => plain(text).split(/[^a-z\d]+/).filter(Boolean);
const single = (word) => (word.length > 3 ? word.replace(/s$/, "") : word);
// Other everyday names for what the shop sells.
const OTHER_NAMES = [[/\bpen ?drives?\b/, "flash drive"], [/\bhard ?dis[ck]s?\b/, "hard drive"], [/\b(head|ear) ?(ph|f)ones?\b|\bhands? ?free\b/, "headphones"], [/\bcameras?\b/, "webcam"], [/\bmice\b/, "mouse"]];
const digits = (word) => word.replace(/\D/g, "");

// Each product's words are worked out once and kept while the product list is in use.
const kept = new WeakMap();
function indexOf(products) {
  if (kept.has(products)) return kept.get(products);
  const entries = products.map((item) => {
    const name = split(`${item.name} ${item.category} ${brandOf(item.name)}`);
    const details = split(`${item.description || ""} ${(item.features || []).join(" ")}`);
    return { item, name, joined: split(item.name).join(""), details };
  });
  const words = new Map();
  for (const { name } of entries) for (const word of new Set(name)) words.set(word, (words.get(word) || 0) + 1);
  const index = { entries, words };
  kept.set(products, index);
  return index;
}

// "headsets under Rs. 6,000" is the words "headsets" and a highest price of 6000.
// Roman Urdu and Urdu put the word after the number: "6000 tak", "6 hazar se kam".
const BEFORE = /\b(?:under|below|less than|upto|up to|within|budget(?: is| of| hai)?:?)\s*(?:rs\.?|pkr)?\s*(\d[\d,]*)\s*(k|hazaa?r|thousand)?(?![a-z\d])/;
const AFTER = /(?:\b(?:rs\.?|pkr)\s*)?\b(\d[\d,]*)\s*(k|hazaa?r|thousand|ہزار)?\s*(?:rs|rupees|rupay|rupaye|روپے)?\s*(?:tak|se kam|se neeche|k[ey] andar|k[ey] under|or less|تک|سے کم|کے اندر)(?![a-z])/;
export function readQuery(query) {
  let max = null;
  const read = (_, number, thousand) => {
    max = Number(number.replace(/,/g, "")) * (thousand ? 1000 : 1);
    return " ";
  };
  let rest = plain(query).replace(BEFORE, read);
  if (max === null) rest = rest.replace(AFTER, read);
  return { words: split(rest), max };
}

const inName = (entry, word) => entry.name.some((own) => own.startsWith(single(word))) || (word.length > 3 && entry.joined.includes(word));
const named = (entries, words) => {
  const whole = words.join("");
  return entries.filter((entry) => words.every((word) => inName(entry, word)) || (whole.length > 3 && entry.joined.includes(whole)));
};
const inDetails = (entry, word) => inName(entry, word) || entry.details.some((own) => own.startsWith(single(word)));

// How many letters must be added, dropped, changed or swapped to turn one word into the other.
function distance(a, b) {
  const rows = [Array.from({ length: b.length + 1 }, (_, index) => index)];
  for (let i = 1; i <= a.length; i += 1) {
    rows[i] = [i];
    for (let j = 1; j <= b.length; j += 1) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

// The shop's own word closest to a misspelled one. Numbers are never changed: G535 and G565 are different products.
function correct(word, words) {
  if (word.length < 4) return word;
  const allowed = word.length < 6 ? 1 : 2;
  let best = null;
  for (const [own, count] of words) {
    if (own.length < 4 || digits(own) !== digits(word) || !/[a-z]{3}/.test(own)) continue;
    const away = distance(word, own);
    const score = away + (own[0] === word[0] ? 0 : 0.5) - Math.min(count, 99) / 1000;
    if (away <= allowed && (!best || score < best.score)) best = { own, score };
  }
  return best?.own || word;
}

// The products for a search. "fixed" is the corrected spelling, when that is what found them.
// "mentioned" means no product has that name, and these only say it in their description.
export function searchProducts(query, products) {
  const { entries, words: known } = indexOf(products);
  const { words, max } = readQuery(query);
  const cheap = (list) => list.map(({ item }) => item).filter((item) => max === null || item.salePrice <= max);
  if (!words.length) return { items: max === null ? [] : cheap(entries), fixed: "", mentioned: false };
  const exact = named(entries, words);
  if (exact.length) return { items: cheap(exact), fixed: "", mentioned: false };
  const renamed = split(OTHER_NAMES.reduce((text, [pattern, name]) => text.replace(pattern, name), words.join(" ")));
  const mentions = renamed.join() === words.join() ? entries.filter((entry) => words.every((word) => inDetails(entry, word))) : [];
  if (mentions.length) return { items: cheap(mentions), fixed: "", mentioned: true };
  const better = renamed.map((word) => (entries.some((entry) => inDetails(entry, word)) ? word : correct(word, known)));
  if (better.join() === words.join()) return { items: [], fixed: "", mentioned: false };
  const items = cheap(named(entries, better));
  return { items, fixed: items.length ? `${better.join(" ")}${max === null ? "" : ` under Rs. ${max.toLocaleString("en-US")}`}` : "", mentioned: false };
}

// What people call a category: "Keyboard", "Headset", "Flash Drive".
const typeOf = (category) => shortCategory(category).split("/")[0].trim();

// The rest of the word being typed: "key" gives "board". After a brand and a space it guesses what is wanted.
export function complete(query, products) {
  const text = plain(query);
  if (text.length !== query.length || !/^[a-z\d]/.test(text) || readQuery(query).max !== null) return "";
  const { entries } = indexOf(products);
  const parts = text.split(/[^a-z\d]+/);
  const last = parts.pop();
  const before = parts.filter(Boolean);
  if (last.length < (before.length ? 1 : 2) && !(before.length === 1 && !last && text.endsWith(" ") && brandOf(before[0]))) return "";
  const pool = before.length ? entries.filter((entry) => before.every((word) => inName(entry, word))) : entries;
  const counts = new Map();
  for (const entry of pool) {
    const types = new Set(split(typeOf(entry.item.category)).map(single));
    const brand = plain(brandOf(entry.item.name));
    for (const word of new Set([...entry.name.map((own) => (types.has(single(own)) ? single(own) : own)), ...types])) {
      if (!word.startsWith(last) || before.some((own) => single(own) === single(word)) || (!last && !types.has(word))) continue;
      // Kinds of products and brands are likelier than any other word in a name.
      counts.set(word, (counts.get(word) || 0) + (types.has(word) || word === brand ? 5 : 1));
    }
  }
  if (counts.has(last)) return "";
  const best = [...counts].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length || a[0].localeCompare(b[0]))[0];
  return best ? best[0].slice(last.length) : "";
}

const STEPS = [1000, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 15000, 20000, 25000, 30000, 50000, 100000];

// Searches worth offering, made only from what the shop sells.
export function ideas(products) {
  const groups = new Map();
  for (const item of products.filter((item) => item.stock > 0)) {
    const name = typeOf(item.category);
    groups.set(name, [...(groups.get(name) || []), item]);
  }
  const big = [...groups].filter(([name]) => !/misc|peripheral|other/i.test(name)).sort((a, b) => b[1].length - a[1].length);
  const pairs = big.map(([name, items]) => {
    const brands = new Map();
    for (const item of items) if (brandOf(item.name)) brands.set(brandOf(item.name), (brands.get(brandOf(item.name)) || 0) + 1);
    return [...brands].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]).map(([brand]) => `${brand} ${name.toLowerCase().replace(/\busb\b/, "USB")}`);
  });
  const prices = big.filter(([, items]) => items.length > 3).map(([name, items]) => {
    const limit = STEPS.find((step) => items.filter((item) => item.salePrice <= step).length >= Math.max(2, items.length / 3));
    return limit && items.some((item) => item.salePrice > limit) ? `${name} under Rs. ${limit.toLocaleString("en-US")}` : null;
  }).filter(Boolean);
  const list = [];
  for (let turn = 0; turn < 6; turn += 1) {
    if (prices[turn]) list.push(prices[turn]);
    for (const own of pairs) if (own[turn]) list.push(own[turn]);
  }
  return list;
}

// Ideas that carry on from what has been typed.
export function suggestions(query, products) {
  const { words, max } = readQuery(query);
  const typed = words.join(" ");
  if (!typed || max !== null) return [];
  const rest = complete(query, products);
  const full = plain(query + rest).trim().replace(/\s+/g, " ");
  const matching = ideas(products).filter((idea) => {
    const own = split(idea);
    return own.map(single).join(" ") !== split(full).map(single).join(" ") && words.every((word) => own.some((part) => part.startsWith(single(word))));
  });
  return [...new Set([...(rest ? [full] : []), ...matching])].slice(0, 3);
}

// The form in which a search is counted: whole words from the shop's own product names, or nothing.
// So nobody's private text is kept, and nobody can put rude words in the popular searches.
export function countable(query, products) {
  const { words, max } = readQuery(searchProducts(query, products).fixed || query);
  if (!words.length || words.length > 4 || max !== null || words.join("").length < 3) return "";
  const { entries } = indexOf(products);
  const pool = entries.filter((entry) => words.every((word) => inName(entry, word)));
  const whole = words.map((word) => {
    const own = pool.flatMap((entry) => entry.name).filter((part) => part.startsWith(single(word)));
    return own.includes(word) ? word : own.sort((a, b) => a.length - b.length || a.localeCompare(b))[0];
  });
  return pool.length && whole.every(Boolean) ? [...new Set(whole)].join(" ") : "";
}
