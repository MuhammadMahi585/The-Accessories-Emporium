import mongoose from "mongoose";

// How often something was searched. It does not say who searched, and it is deleted after 90 days without a search.
const searchSchema = new mongoose.Schema({
  _id: { type: String, required: true, maxlength: 100 },
  count: { type: Number, default: 0, index: true },
  lastAt: { type: Date, required: true, index: { expires: 90 * 86400 } },
}, { versionKey: false });

export default mongoose.models.Search || mongoose.model("Search", searchSchema);
