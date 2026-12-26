import mongoose from "mongoose";

// One visit to the shop. No IP address is kept, and MongoDB deletes the entry after 13 months.
const visitSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  visitor: { type: String, required: true, index: true },
  isNewVisitor: { type: Boolean, default: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  startedAt: { type: Date, required: true, index: true },
  lastAt: { type: Date, required: true },
  seconds: { type: Number, default: 0 },
  turn: { type: Number, default: 0 },
  pages: [{ _id: false, path: { type: String, maxlength: 200 }, seconds: { type: Number, default: 0 } }],
  channel: { type: String, default: "direct" },
  source: { type: String, maxlength: 60 },
  device: String,
  country: { type: String, maxlength: 60 },
  city: { type: String, maxlength: 80 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { versionKey: false });

export default mongoose.models.Visit || mongoose.model("Visit", visitSchema);
