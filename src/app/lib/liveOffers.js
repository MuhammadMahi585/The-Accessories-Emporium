import Offer from "@/app/models/offers";
import { isLive } from "./pricing";

export async function getLiveOffers() {
  const offers = await Offer.find({ active: true }).sort({ createdAt: -1 }).lean();
  return offers.filter((offer) => isLive(offer));
}
