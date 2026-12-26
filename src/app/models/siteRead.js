import mongoose from "mongoose";

// How often a search engine or AI tool read the site on one day.
const siteReadSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  day: { type: String, required: true },
  reader: { type: String, required: true },
  count: { type: Number, default: 0 },
  lastAt: Date,
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { versionKey: false });

export default mongoose.models.SiteRead || mongoose.model("SiteRead", siteReadSchema);
