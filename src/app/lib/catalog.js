import { cache } from "react";
import dbConnect from "./db";
import { getLiveOffers } from "./liveOffers";
import { withPrice } from "./pricing";
import Product from "@/app/models/products";
import Review from "@/app/models/reviews";

// Reads the shop on the server, so pages arrive with the products already in them.
// Search engines and AI tools read that first reply; most AI tools never run scripts.
const plain = (value) => JSON.parse(JSON.stringify(value));

export const getCatalog = cache(async () => {
  try {
    await dbConnect();
    const [products, offers, reviews] = await Promise.all([Product.find().sort({ createdAt: -1 }).lean(), getLiveOffers(), Review.find().select("product rating").lean()]);
    const ratings = new Map();
    for (const { product, rating } of reviews) ratings.set(String(product), [...(ratings.get(String(product)) || []), rating]);
    const rated = (item) => {
      const given = ratings.get(String(item._id));
      return given ? { ...item, rating: given.reduce((sum, value) => sum + value, 0) / given.length, ratingCount: given.length } : item;
    };
    return plain({ products: products.map((item) => rated(withPrice(item, offers))), offers: offers.filter((offer) => offer.showOnHome) });
  } catch (error) {
    console.error("Catalog did not load:", error.message);
    return { products: null, offers: [] };
  }
});

// Null when the product does not exist. Throws when the database cannot be reached.
export const getProductPage = cache(async (id) => {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  await dbConnect();
  const [product, offers, reviews] = await Promise.all([
    Product.findById(id).lean(),
    getLiveOffers(),
    Review.find({ product: id }).sort({ createdAt: -1 }).select("name rating comment createdAt").lean(),
  ]);
  if (!product) return null;
  const related = await Product.find({ category: product.category, _id: { $ne: product._id }, stock: { $gt: 0 } }).limit(5).lean();
  return plain({ product: withPrice(product, offers), related: related.map((item) => withPrice(item, offers)), reviews });
});
