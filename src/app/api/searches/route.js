import { NextResponse } from "next/server";
import { ApiError, failure, readJson, text } from "@/app/lib/api";
import dbConnect from "@/app/lib/db";
import { getUserId } from "@/app/lib/getUserId";
import { addressOf, limit } from "@/app/lib/rateLimit";
import { countable } from "@/app/lib/search";
import { isRobot } from "@/app/lib/sources";
import Product from "@/app/models/products";
import Search from "@/app/models/search";

// A search counts as popular once it has been made this often.
const ENOUGH = 3;
const done = () => new NextResponse(null, { status: 204 });

export async function GET() {
  try {
    await dbConnect();
    const found = await Search.find({ count: { $gte: ENOUGH } }).sort({ count: -1, lastAt: -1 }).limit(6).select("_id").lean();
    return NextResponse.json({ success: true, searches: found.map((entry) => entry._id) });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request) {
  try {
    const testing = /^(localhost|127\.|\[::1\])/.test(request.headers.get("host") || "") && process.env.COUNT_LOCAL_VISITS !== "1";
    if (testing || isRobot(request.headers.get("user-agent") || "")) return done();
    const { term } = await readJson(request);
    const asked = text(term, 100);
    if (!asked) throw new ApiError("The search could not be read.");
    await limit("search", addressOf(request), 60, 10);
    if ((await getUserId())?.type === "admin") return done();
    const name = countable(asked, await Product.find().select("name category").lean());
    if (!name) return done();
    // One person searching the same thing all day counts once.
    const first = await limit(`search ${name}`, addressOf(request), 1, 1440).then(() => true, (error) => {
      if (error.status === 429) return false;
      throw error;
    });
    if (first) await Search.findOneAndUpdate({ _id: name }, { $inc: { count: 1 }, $set: { lastAt: new Date() } }, { upsert: true });
    return done();
  } catch (error) {
    return failure(error);
  }
}
