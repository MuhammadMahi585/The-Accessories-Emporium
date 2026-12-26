import mongoose from "mongoose";

const offerSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  // Empty code: the discount applies by itself. With a code: the customer enters it in the cart.
  code: { type: String, default: "", uppercase: true, trim: true },
  kind: { type: String, enum: ["percent", "amount"], default: "percent" },
  value: { type: Number, required: true, min: 1 },
  scope: { type: String, enum: ["all", "category", "products"], default: "all" },
  category: { type: String, default: "" },
  products: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  minOrder: { type: Number, default: 0, min: 0 },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
  active: { type: Boolean, default: true },
  showOnHome: { type: Boolean, default: true },
}, { timestamps: true, versionKey: false, autoCreate: false, autoIndex: false });

export default mongoose.models.Offer || mongoose.model("Offer", offerSchema);
