import dbConnect from "./db";
import SiteRead from "@/app/models/siteRead";

const KEEP = 400 * 86400000;

export async function noteReader(reader) {
  await dbConnect();
  const now = new Date();
  // The day in Pakistan.
  const day = new Date(now.getTime() + 5 * 3600000).toISOString().slice(0, 10);
  const key = `${day}|${reader}`;
  await SiteRead.findOneAndUpdate({ key }, { $inc: { count: 1 }, $set: { lastAt: now }, $setOnInsert: { day, reader, expiresAt: new Date(now.getTime() + KEEP) } }, { upsert: true });
}
