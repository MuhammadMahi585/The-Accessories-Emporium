import { revalidateTag, unstable_cache } from "next/cache";
import dbConnect from "./db";
import Offer from "@/app/models/offers";
import Product from "@/app/models/products";
import Review from "@/app/models/reviews";

const TAG = "shop";
const plain = (value) => JSON.parse(JSON.stringify(value));

// The shop as it is stored, kept between visits so a page doesn't wait for the database.
// Prices are worked out later, on each visit, so an offer still starts and ends on time.
// A failed read is never kept. After a minute the next visit also starts a fresh read.
export const readShop = unstable_cache(
  async () => {
    await dbConnect();
    const [products, offers, reviews] = await Promise.all([Product.find().sort({ createdAt: -1 }).lean(), Offer.find({ active: true }).sort({ createdAt: -1 }).lean(), Review.find().select("product rating").lean()]);
    return plain({ products, offers, reviews });
  },
  ["shop-data"],
  { tags: [TAG], revalidate: 60 },
);

export const readReviews = unstable_cache(
  async (product) => {
    await dbConnect();
    return plain(await Review.find({ product }).sort({ createdAt: -1 }).select("name rating comment createdAt").lean());
  },
  ["product-reviews"],
  { tags: [TAG], revalidate: 60 },
);

// Call this after any change to products, stock, offers or reviews, so the next visitor sees it.
export const shopChanged = () => revalidateTag(TAG, { expire: 0 });
