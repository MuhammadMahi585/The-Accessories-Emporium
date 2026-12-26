import { NextResponse } from "next/server";
import { ApiError, failure, readJson, text } from "@/app/lib/api";
import dbConnect from "@/app/lib/db";
import { getUserId } from "@/app/lib/getUserId";
import { addressOf, limit } from "@/app/lib/rateLimit";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { deviceOf, isRobot, sourceOf } from "@/app/lib/sources";
import { periodStart, summarise } from "@/app/lib/traffic";
import Orders from "@/app/models/orders";
import SiteRead from "@/app/models/siteRead";
import User from "@/app/models/user";
import Visit from "@/app/models/visit";

const KEEP = 400 * 86400000;
const MAX_PAGES = 80;
const done = () => new NextResponse(null, { status: 204 });
const id = (value) => {
  const code = text(value, 40);
  if (!/^[a-f\d-]{32,40}$/i.test(code)) throw new ApiError("The visit could not be read.");
  return code;
};
// Accounts from before dates were saved: MongoDB's own ID starts with the time it was made.
const madeAt = (key) => new Date(parseInt(String(key).slice(0, 8), 16) * 1000);
const place = (request, name) => {
  try {
    return decodeURIComponent(request.headers.get(name) || "").slice(0, 80);
  } catch {
    return "";
  }
};

// Counts a visit. Sent by every shop page when it opens, once a minute while it is used, and when it closes.
export async function POST(request) {
  try {
    const agent = request.headers.get("user-agent") || "";
    // Someone working on the shop on their own computer is not a visitor.
    const testing = /^(localhost|127\.|\[::1\])/.test(request.headers.get("host") || "") && process.env.COUNT_LOCAL_VISITS !== "1";
    if (testing || isRobot(agent)) return done();
    const body = await readJson(request);
    const visit = id(body.visit);
    const visitor = id(body.visitor);
    const path = text(body.path, 200).split(/[?#]/)[0];
    if (!path.startsWith("/")) throw new ApiError("The visit could not be read.");

    const user = await getUserId();
    // The owner's own visits would make the numbers look better than they are.
    if (user?.type === "admin") return done();
    await dbConnect();
    const now = new Date();
    const known = await Visit.findById(visit).lean();

    if (!known) {
      await limit("visit", addressOf(request), 300, 10);
      const from = sourceOf({ referrer: text(body.referrer, 500), search: text(body.search, 500), own: request.headers.get("host") || "" });
      await Visit.create({
        _id: visit, visitor, isNewVisitor: !(await Visit.exists({ visitor })), user: user?.userId || null, startedAt: now, lastAt: now, pages: [{ path, seconds: 0 }], ...from,
        device: deviceOf(agent), country: place(request, "x-vercel-ip-country"), city: place(request, "x-vercel-ip-city"), expiresAt: new Date(now.getTime() + KEEP),
      }).catch((error) => {
        if (error.code !== 11000) throw error;
      });
      return done();
    }

    const opened = body.open === true;
    const parts = [body.earlier && { path: text(body.earlier.path, 200), seconds: body.earlier.seconds }, { path, seconds: body.seconds }].filter(Boolean);
    let entry = known;
    // Two messages can arrive together. The turn number makes sure neither overwrites the other.
    for (let attempt = 0; entry && attempt < 4; attempt += 1) {
      const pages = entry.pages.map((page) => ({ path: page.path, seconds: page.seconds }));
      // Nobody can claim more time than has really passed.
      let left = Math.max(0, (now - new Date(entry.startedAt)) / 1000 + 5 - entry.seconds);
      let total = 0;
      const again = opened && pages.at(-1)?.path === path && now - new Date(entry.lastAt) < 3000;
      if (opened && !again && pages.length < MAX_PAGES) pages.push({ path, seconds: 0 });
      for (const part of parts) {
        const seconds = Math.round(Math.max(0, Math.min(Number(part.seconds) || 0, left, 120)));
        const page = pages.findLast((item) => item.path === part.path);
        if (!page) continue;
        page.seconds += seconds;
        total += seconds;
        left -= seconds;
      }
      const change = { pages, seconds: entry.seconds + total, lastAt: now, turn: (entry.turn || 0) + 1, ...(user ? { user: user.userId } : {}) };
      if ((await Visit.updateOne({ _id: visit, turn: entry.turn || 0 }, { $set: change })).modifiedCount) break;
      entry = await Visit.findById(visit).lean();
    }
    return done();
  } catch (error) {
    return failure(error);
  }
}

// The figures for the admin's visitors page.
export async function GET(request) {
  try {
    await requireAdmin();
    const range = text(new URL(request.url).searchParams.get("range"), 5) || "30d";
    const now = new Date();
    const since = periodStart(range, now, 2);
    const [visits, accountVisits, users, orders, reads, first] = await Promise.all([
      Visit.find(since ? { startedAt: { $gte: since } } : {}).sort({ startedAt: -1 }).limit(50000).lean(),
      Visit.find({ user: { $ne: null } }).select("user source channel seconds startedAt lastAt").sort({ startedAt: -1 }).limit(50000).lean(),
      User.find({ type: "customer" }).select("name email createdAt").lean(),
      Orders.find().select("user totalAmount status createdAt").lean(),
      SiteRead.find().lean(),
      Visit.find().sort({ startedAt: 1 }).limit(1).select("startedAt").lean(),
    ]);
    return NextResponse.json({ success: true, since: first[0]?.startedAt || null, ...summarise({ visits, accountVisits, users: users.map((user) => ({ ...user, createdAt: user.createdAt || madeAt(user._id) })), orders, reads, range, since: first[0]?.startedAt, now }) });
  } catch (error) {
    return failure(error);
  }
}
