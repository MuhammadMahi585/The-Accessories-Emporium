import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, default: "Customer" },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, default: "", maxlength: 600 },
}, { timestamps: true, versionKey: false, autoCreate: false, autoIndex: false });

export default mongoose.models.Review || mongoose.model("Review", reviewSchema);
