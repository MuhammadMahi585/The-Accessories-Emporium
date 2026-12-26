import { ApiError, text } from "./api";
import { rankPhotos } from "./photoMatch";

const SERVICES = [
  {
    key: "SERPER_API_KEY",
    ask: (name, key) => fetch("https://google.serper.dev/images", { method: "POST", headers: { "X-API-KEY": key, "Content-Type": "application/json" }, body: JSON.stringify({ q: name }), signal: AbortSignal.timeout(10000) }),
    read: (data) => (data.images || []).map((item) => ({ url: item.imageUrl, preview: item.thumbnailUrl, title: item.title, site: item.domain || item.source, width: item.imageWidth, height: item.imageHeight })),
  },
  {
    key: "BRAVE_SEARCH_API_KEY",
    ask: (name, key) => fetch(`https://api.search.brave.com/res/v1/images/search?${new URLSearchParams({ q: `${name} product`, count: "30", safesearch: "strict" })}`, { headers: { "X-Subscription-Token": key, Accept: "application/json" }, signal: AbortSignal.timeout(10000) }),
    read: (data) => (data.results || []).map((item) => ({ url: item.properties?.url, preview: item.thumbnail?.src, title: item.title, site: item.source, width: item.properties?.width, height: item.properties?.height })),
  },
];

const secure = (link) => typeof link === "string" && link.length < 2000 && link.startsWith("https://");

// Photos on the web for a product name, the likeliest first.
export async function searchPhotos(name) {
  const service = SERVICES.find(({ key }) => process.env[key]);
  if (!service) throw new ApiError("Photo search isn't switched on yet. Add SERPER_API_KEY to your settings, then restart the site.", 501);
  const response = await service.ask(name, process.env[service.key]).catch(() => null);
  if (!response?.ok) {
    console.error("Photo search failed:", response?.status ?? "no answer");
    const refused = [401, 403, 422].includes(response?.status);
    const used = [400, 402, 429].includes(response?.status);
    throw new ApiError(refused ? `The photo search key was refused. Check ${service.key}.` : used ? "The photo searches are used up for now. Try again later." : "Photo search is not answering. Try again in a minute.", 502);
  }
  const found = service.read(await response.json().catch(() => ({})))
    .filter((item) => secure(item.url) && secure(item.preview))
    .map((item) => ({ url: item.url, preview: item.preview, title: text(item.title, 120), site: text(item.site, 80), width: Number(item.width) || 0, height: Number(item.height) || 0 }))
    .filter((item) => !item.width || Math.min(item.width, item.height) >= 300);
  return rankPhotos(name, found).slice(0, 18);
}
