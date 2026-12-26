import User from "@/app/models/user";
import { productHref } from "./format";
import { createMailer } from "./mailer";
import { SITE_ADDRESS, STORE, STORE_NAME } from "./store";

const safe = (value) => String(value).replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`);

// Asks a customer for an honest review once their order has arrived.
export async function askForReview(order) {
  const user = await User.findById(order.user).select("name email").lean();
  if (!user?.email || !SITE_ADDRESS) return;
  const items = order.items.filter((item) => item.product).slice(0, 6).map((item) => ({ name: item.name || "Your product", link: `${SITE_ADDRESS}${productHref({ name: item.name, _id: item.product })}#reviews` }));
  if (!items.length) return;
  await createMailer().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: `How is your order from ${STORE_NAME}?`,
    text: `Your order has been delivered. How is it? Your review helps other customers choose.\n\n${items.map((item) => `${item.name}: ${item.link}`).join("\n")}\n\nIs something wrong? Call ${STORE.phone}.`,
    html: `<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222;">
      <h2>How is your order?</h2>
      <p>Your order from ${STORE_NAME} has been delivered. Your review helps other customers choose.</p>
      <ul>${items.map((item) => `<li><a href="${safe(item.link)}">Review ${safe(item.name)}</a></li>`).join("")}</ul>
      <p>Is something wrong? Call ${STORE.phone}.</p>
    </div>`,
  });
}
