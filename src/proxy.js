import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { readerOf } from "./app/lib/sources";

// Runs before every API call and dashboard page. The API routes check the account again
// in the database; this is the first gate, not the only one.
const refuse = (message, status) => NextResponse.json({ success: false, message, error: message }, { status });

export async function proxy(request, event) {
  const { pathname } = request.nextUrl;

  if (!/^\/(api|components)\//.test(pathname)) {
    // A search engine or AI tool is reading the shop. Counted after the reply, so it waits for nothing.
    const reader = readerOf(request.headers.get("user-agent") || "");
    if (reader) event.waitUntil(import("./app/lib/siteReads").then(({ noteReader }) => noteReader(reader[0])).catch((error) => console.error("A reader was not counted:", error.message)));
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return NextResponse.next();
    // Other websites must not be able to act as a signed-in customer.
    const origin = request.headers.get("origin");
    if (origin) {
      let host = "";
      try {
        host = new URL(origin).host;
      } catch {}
      if (host !== (request.headers.get("x-forwarded-host") || request.headers.get("host"))) return refuse("This request came from another website.", 403);
    }
    const size = Number(request.headers.get("content-length") || 0);
    if (size > (pathname === "/api/upload" ? 6_000_000 : 200_000)) return refuse("That is too large to send.", 413);
    return NextResponse.next();
  }

  const go = (path) => NextResponse.redirect(new URL(path, request.url));
  try {
    const { payload } = await jwtVerify(request.cookies.get("token")?.value || "", new TextEncoder().encode(process.env.JWT_SECRET), { algorithms: ["HS256"] });
    const home = payload.type === "admin" ? "/components/dashboard/admin" : "/components/dashboard/customer";
    return pathname.startsWith(home) ? NextResponse.next() : go(home);
  } catch {
    return go("/components/authentication/login");
  }
}

export const config = {
  matcher: [
    "/api/:path*",
    "/components/dashboard/admin/:path*",
    "/components/dashboard/customer/:path*",
    // Every other page, but only for the readers named in lib/sources.js.
    {
      source: "/((?!api/|components/|_next/|assets/|.*\\.(?:png|jpg|jpeg|svg|webp|ico|js|css)$).*)",
      has: [{ type: "header", key: "user-agent", value: ".*(OAI-SearchBot|ChatGPT-User|GPTBot|Claude-SearchBot|Claude-User|ClaudeBot|Perplexity-User|PerplexityBot|MistralAI-User|DuckAssistBot|meta-externalagent|Amazonbot|CCBot|Googlebot|bingbot|Applebot|DuckDuckBot|YandexBot).*" }],
    },
  ],
};
