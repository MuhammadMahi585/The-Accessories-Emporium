import { COD_NOTE, DELIVERY_NOTE, RETURN_NOTE } from "./delivery";
import { STORE } from "./store";

// Used by the help page, search engines and the assistant, so all three give the same answer.
export const HELP = [
  ["Where is the shop?", `${STORE.street}, ${STORE.city}, Pakistan. Call ${STORE.phone} before you visit.`],
  ["How do I order online?", "Create an account, add products to your cart, enter your delivery address and choose how to pay. With cash on delivery we call you to confirm. If you pay first, your order starts once the store has checked the payment."],
  ["How can I pay?", `Cash on delivery, JazzCash, EasyPaisa or bank transfer. Cash on delivery: ${COD_NOTE} The others: the cart shows the account to pay into, then you enter your transaction ID and upload a photo of the receipt.`],
  ["How do I track my order?", "Sign in and open Orders. You can see each step, from packed to delivered, and the courier's tracking number once it has been sent."],
  ["Where do I enter a coupon code?", "In the cart, before you pay. Codes don't apply to items that are already on sale."],
  ["My payment was not accepted. What now?", `Open Payments to read the store's note, then send the payment again from your cart or call ${STORE.phone}.`],
  ["What does the site record about my visit?", "Which pages are opened and for how long, the kind of device, the town, and the website you came from. Only the store sees this, to improve the shop. It is deleted after 13 months."],
  ["What does delivery cost?", `${DELIVERY_NOTE} The cost depends on your address. Call ${STORE.phone} to ask.`],
  ["Can I return a product?", `${RETURN_NOTE} Please check it while the rider is still with you.`],
  ["Who answers in Ask Beat?", "An AI, using this shop's own products and rules. It can be wrong, so call us if something matters. Your questions are sent to Google, which may read them and use them to improve its services, so don't type private details. It is for people aged 18 and over."],
];
