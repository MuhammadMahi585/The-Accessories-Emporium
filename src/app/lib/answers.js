import { SHOP, shortCategory } from "./format";
import { HELP } from "./help";
import { readQuery } from "./search";
import { STORE } from "./store";

// Tried in this order: a question about a rejected or late order also mentions "pay" or "order".
const TOPICS = [
  [8, /\breturn|exchange|broken|damaged|faulty|defect/],
  [2, /cash on delivery|\bcod\b/],
  [5, /reject|not accepted|refund|declined/],
  [3, /track|status|deliver|shipping|courier|parcel|arriv|(my|the) order/],
  [4, /coupon|code|discount|offer/],
  [2, /pay|jazz|easypaisa|bank|cash/],
  [0, /where|address|visit|location|phone|contact|email|number|collect|pick ?up/],
  [1, /place|how.*(order|buy)|checkout/],
];
const COST = /cost|charge|fee|free|much|price/;
// Words that say nothing about which product is meant.
const SKIP = new Set(`broken charge charges cod damaged defective exchange faulty policy problem return returned returns separate a about accepted address an and any are arrive at available bank best buy call can cash checkout code collect contact cost could coupon courier declined deliver delivered delivery discount do does email enter for free from get good got has have hello help hi how i if in is it know like location looking me much my need new not number of offer on online or order parcel pay payment phone pickup place please price refund reject rejected sell shipping shop should show status stock store than that the their them there these they this to track us visit want was we what when where which who will with work would you your`.split(" "));

// Answers come from the help page and the real product list. Nothing is made up.
export function answer(question, products = []) {
  const text = question.toLowerCase().trim();
  const exact = HELP.find(([title]) => title.toLowerCase() === text);
  if (exact) return { text: exact[1] };
  if (/\bsell\b|categor/.test(text)) {
    const names = [...new Set(products.map((item) => shortCategory(item.category)))];
    return { text: names.length ? `We sell ${names.join(", ")}.` : "You can see everything on the shop page.", link: { href: SHOP, label: "See all products" } };
  }
  // "under Rs. 8,000" is a budget, not part of a name.
  const { words: asked, max } = readQuery(text);
  const words = asked.filter((word) => word.length > 1 && !SKIP.has(word)).map((word) => (word.length > 3 ? word.replace(/s$/, "") : word));
  const found = products
    .filter((item) => max === null || item.salePrice <= max)
    .map((item) => {
      const name = ` ${`${item.name} ${item.category}`.toLowerCase().replace(/[^a-z\d]+/g, " ")} `;
      return { item, score: words.filter((word) => name.includes(word.length > 2 ? ` ${word}` : ` ${word} `)).length };
    })
    .filter(({ score }) => score)
    .sort((a, b) => b.score - a.score || (b.item.stock > 0) - (a.item.stock > 0));
  if (found.length) return { text: "These match:", products: found.slice(0, 3).map(({ item }) => item) };
  if (/deliver|shipping/.test(text) && COST.test(text)) return { text: HELP[7][1] };
  const topic = TOPICS.find(([, pattern]) => pattern.test(text));
  if (topic) return { text: HELP[topic[0]][1] };
  return { text: `I don't know that one. Call the shop on ${STORE.phone} and they can help.` };
}
