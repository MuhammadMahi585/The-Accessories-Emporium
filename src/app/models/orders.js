import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: "User", 
      required: true 
    },
    items: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
      name: {type: String},
      priceAtPurchase: { type: Number, required: true }, 
      quantity: { type: Number, min: 1 },
    }],
    shippingAddress: {
      street: { type: String },
      city: { type: String },
      state: { type: String },
      postalCode: { type: String },
      country: { type: String, default: "Pakistan" },
      isDefault: { type: Boolean, default: true }
    },    
    paymentMethod: {
      type: String,
      enum: ["COD", "JazzCash", "EasyPaisa", "Bank"],
      default: "JazzCash"
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "completed", "failed", "refunded"],
      default: "pending"
    },
    paymentRef: { type: String },
    paymentProofUrl: { type: String },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment"
    },
    paymentReviewedAt: { type: Date },
    status: {
      type: String,
      enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
      default: "pending"
    },
    couponCode: { type: String, default: "" },
    couponDiscount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    // Paid to the rider on top of the total. Empty until the shop has set it.
    deliveryCharge: { type: Number, min: 0, default: null },
    courier: { type: String, default: "" },
    trackingNumber: String,
    // When the order reached each status, for the tracking page.
    statusDates: {
      pending: Date,
      processing: Date,
      shipped: Date,
      delivered: Date,
      cancelled: Date,
    },
  }, { timestamps: true });

  const Orders = mongoose.models.Orders || mongoose.model("Orders", orderSchema);
  export default Orders;
  