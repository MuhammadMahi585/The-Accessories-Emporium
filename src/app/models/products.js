import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Product name is required"],
    trim: true
  },
  price: {
    type: Number,
    required: [true, "Product price is required"],
    min: [0, "Price must be a positive number"]
  },
  description: {
    type: String,
    required: [true, "Product description is required"],
    trim: true
  },
  category: {
    type: String,
    required: [true, "Product category is required"],
    trim: true,
    maxlength: [60, "Use 60 characters or fewer for the category"]
  },
  subcategory: {
    type: String,
    trim: true
  },
  stock: {
    type: Number,
    required: [true, "Product stock is required"],
    min: [0, "Stock cannot be negative"],
    default: 0
  },
  displayImage: {
    type: String,
    trim: true,
    default: ""
  },
  // Percent off this product. Leave the end date empty to keep it running.
  discountPercent: {
    type: Number,
    min: [0, "Discount cannot be negative"],
    max: [90, "Discount cannot be more than 90 percent"],
    default: 0
  },
  discountEndsAt: {
    type: Date,
    default: null
  },
  // Short facts such as "Storage: 64 GB", shown as a list on the product page.
  features: [{ type: String, trim: true, maxlength: 160 }],
  // Photos taken around the product, in order, for the 360 degree viewer.
  spinImages: [{ type: String }],
  // Short turning video shown on the product page.
  videoUrl: { type: String, default: "" },
  images: [{
    type: String,
    required: [true, "At least one product image is required"]
  }]
}, { 
  timestamps: true, 
  versionKey: false 
});


productSchema.index({ name: 'text', description: 'text', category: 'text' });

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);

export default Product;
