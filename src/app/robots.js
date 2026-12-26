import { SITE_URL } from "./lib/store";

// Everyone may read the shop, including AI tools such as ChatGPT, Claude, Gemini and Perplexity.
export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
