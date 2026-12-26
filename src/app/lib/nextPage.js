// Where to go after signing in. Only pages on this site are accepted, so a link can't send
// a customer to a copy of the store.
export function nextPage(fallback) {
  try {
    const wanted = new URLSearchParams(window.location.search).get("next");
    if (!wanted?.startsWith("/")) return fallback;
    const url = new URL(wanted, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname.startsWith("//") || url.pathname.startsWith("/components/authentication")) return fallback;
    return url.pathname + url.search;
  } catch {
    return fallback;
  }
}
export const homeOf = (role) => (role === "admin" ? "/components/dashboard/admin" : "/");
