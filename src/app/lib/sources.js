import { fromGoogleAd } from "./googleAds";

// Where a visit came from, worked out from the page that linked here.
export const CHANNELS = { search: "Search engine", ai: "AI tool", social: "Social media", ad: "Ad", site: "Other website", direct: "Typed in or unknown" };

const PLACES = [
  ["ai", "ChatGPT", /(^|\.)(chatgpt\.com|chat\.openai\.com|openai)$/],
  ["ai", "Gemini", /^(gemini|bard)\.google\.com$/],
  ["ai", "Perplexity", /(^|\.)perplexity(\.ai)?$/],
  ["ai", "Claude", /(^|\.)claude\.ai$/],
  ["ai", "Copilot", /^copilot\.(microsoft|cloud\.microsoft)(\.com)?$/],
  ["ai", "Grok", /(^|\.)(grok\.com|x\.ai)$/],
  ["ai", "Meta AI", /(^|\.)meta\.ai$/],
  ["ai", "DeepSeek", /(^|\.)deepseek\.com$/],
  ["ai", "Mistral", /(^|\.)mistral\.ai$/],
  ["search", "Google", /(^|\.)google\.[a-z.]{2,6}$|googlequicksearchbox/],
  ["search", "Bing", /(^|\.)bing\.com$/],
  ["search", "DuckDuckGo", /(^|\.)duckduckgo\.com$/],
  ["search", "Yahoo", /(^|\.)yahoo\.[a-z.]{2,6}$/],
  ["search", "Yandex", /(^|\.)yandex\.[a-z.]{2,6}$/],
  ["search", "Ecosia", /(^|\.)ecosia\.org$/],
  ["search", "Brave Search", /^search\.brave\.com$/],
  ["social", "Facebook", /(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$|^(facebook|fb)$/],
  ["social", "Instagram", /(^|\.)instagram(\.com)?$|^ig$/],
  ["social", "WhatsApp", /(^|\.)(whatsapp\.com|wa\.me)$|^whatsapp$/],
  ["social", "TikTok", /(^|\.)tiktok(\.com)?$/],
  ["social", "YouTube", /(^|\.)(youtube\.com|youtu\.be)$|^youtube$/],
  ["social", "X", /(^|\.)(x\.com|twitter\.com|t\.co)$|^twitter$/],
  ["social", "LinkedIn", /(^|\.)(linkedin\.com|lnkd\.in)$/],
  ["social", "Reddit", /(^|\.)reddit\.com$/],
  ["social", "Pinterest", /(^|\.)pinterest\.[a-z.]{2,6}$/],
];

const hostOf = (link) => {
  try {
    return new URL(link).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};

// referrer: the page before this one. search: the address's own ?utm_source=... part. own: this shop's host.
export function sourceOf({ referrer = "", search = "", own = "" }) {
  const query = new URLSearchParams(search);
  const googleAd = fromGoogleAd(search);
  if (googleAd || /^(cpc|ppc|paid|paidsearch)$/i.test(query.get("utm_medium") || "")) return { channel: "ad", source: googleAd ? "Google Ads" : (query.get("utm_source") || "Ad").slice(0, 60) };
  const named = (query.get("utm_source") || "").toLowerCase().trim().slice(0, 60);
  const host = hostOf(referrer);
  for (const place of [named, host]) {
    const known = place && PLACES.find(([, , pattern]) => pattern.test(place));
    if (known) return { channel: known[0], source: known[1] };
  }
  if (named) return { channel: "site", source: named };
  if (!host || host === own.toLowerCase().replace(/^www\./, "").split(":")[0]) return { channel: "direct", source: CHANNELS.direct };
  return { channel: "site", source: host.slice(0, 60) };
}

// Programs that read the site for search engines and AI tools. src/proxy.js lists the same names.
export const READERS = [
  ["OAI-SearchBot", "ai", "ChatGPT search"],
  ["ChatGPT-User", "ai", "ChatGPT, opened for a person"],
  ["GPTBot", "ai", "OpenAI, for its models"],
  ["Claude-SearchBot", "ai", "Claude search"],
  ["Claude-User", "ai", "Claude, opened for a person"],
  ["ClaudeBot", "ai", "Claude, for its models"],
  ["Perplexity-User", "ai", "Perplexity, opened for a person"],
  ["PerplexityBot", "ai", "Perplexity search"],
  ["MistralAI-User", "ai", "Mistral, opened for a person"],
  ["DuckAssistBot", "ai", "DuckDuckGo AI answers"],
  ["meta-externalagent", "ai", "Meta AI"],
  ["Amazonbot", "ai", "Amazon"],
  ["CCBot", "ai", "Common Crawl, used by many AI models"],
  ["Googlebot", "search", "Google"],
  ["bingbot", "search", "Bing and Copilot"],
  ["Applebot", "search", "Apple, Siri and Spotlight"],
  ["DuckDuckBot", "search", "DuckDuckGo"],
  ["YandexBot", "search", "Yandex"],
];
export const readerOf = (agent = "") => READERS.find(([name]) => agent.toLowerCase().includes(name.toLowerCase())) || null;
export const isRobot = (agent = "") => !agent || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl|wget|python|axios|node/i.test(agent);
export const deviceOf = (agent = "") => (/ipad|tablet|android(?!.*mobile)/i.test(agent) ? "Tablet" : /mobi|iphone|android/i.test(agent) ? "Phone" : "Computer");
