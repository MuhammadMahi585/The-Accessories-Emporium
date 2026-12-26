import { cache } from "react";
import dbConnect from "./db";
import { isLive, withPrice } from "./pricing";
import { readReviews, readShop } from "./shopData";
import Product from "@/app/models/products";

// Reads the shop on the server, so pages arrive with the products already in them.
// Search engines and AI tools read that first reply; most AI tools never run scripts.
export const getCatalog = cache(async () => {
  try {
    const { products, offers: active, reviews } = await readShop();
    const offers = active.filter((offer) => isLive(offer));
    const ratings = new Map();
    for (const { product, rating } of reviews) ratings.set(product, [...(ratings.get(product) || []), rating]);
    const rated = (item) => {
      const given = ratings.get(item._id);
      return given ? { ...item, rating: given.reduce((sum, value) => sum + value, 0) / given.length, ratingCount: given.length } : item;
    };
    return { products: products.map((item) => rated(withPrice(item, offers))), offers: offers.filter((offer) => offer.showOnHome) };
  } catch (error) {
    console.error("Catalog did not load:", error.message);
    return { products: null, offers: [] };
  }
});

// Null when the product does not exist. Throws when the database cannot be reached.
export const getProductPage = cache(async (id) => {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;
  const key = id.toLowerCase();
  const [shop, reviews] = await Promise.all([readShop(), readReviews(key)]);
  let product = shop.products.find((item) => item._id === key);
  if (!product) {
    // It may have been added a moment ago.
    await dbConnect();
    product = JSON.parse(JSON.stringify(await Product.findById(key).lean()));
  }
  if (!product) return null;
  const offers = shop.offers.filter((offer) => isLive(offer));
  const related = shop.products.filter((item) => item.category === product.category && item._id !== product._id && item.stock > 0).slice(-5).reverse();
  return { product: withPrice(product, offers), related: related.map((item) => withPrice(item, offers)), reviews };
});
