import { STORE } from "./store";

// The shop's delivery and return rules. Every page takes them from here, so they always say the same.
export const METHODS = { COD: "Cash on delivery", JazzCash: "JazzCash", EasyPaisa: "EasyPaisa", Bank: "Bank transfer" };
export const methodName = (method) => METHODS[method] || method || "Not given";
export const PAY_WITH = "cash on delivery, JazzCash, EasyPaisa or bank transfer";
export const DELIVERY_PAGE = "/delivery-and-returns";
export const DELIVERY_NOTE = "Delivery charges are separate. They are not part of the prices or the total on this site.";
export const COD_NOTE = "We call you to confirm the order and tell you the delivery charge. When it arrives, you pay the rider for the products plus the delivery charge.";
export const RETURN_NOTE = "Check your product when you collect it. If there is any problem with it, give it back to the delivery rider.";
export const RULES = [
  ["Delivery charges", [DELIVERY_NOTE, `Call ${STORE.phone} to ask what delivery to your address costs.`]],
  ["Cash on delivery", [COD_NOTE]],
  ["Returns", [RETURN_NOTE, "Please check it while the rider is still with you.", `Paid before delivery and gave the product back? Call ${STORE.phone} about your money.`]],
];
