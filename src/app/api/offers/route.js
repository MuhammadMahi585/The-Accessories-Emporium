import { NextResponse } from "next/server";
import { failure, objectId, readJson } from "@/app/lib/api";
import dbConnect from "@/app/lib/db";
import Offer from "@/app/models/offers";
import { denyUnlessAdmin } from "@/app/lib/requireAdmin";
import { getLiveOffers } from "@/app/lib/liveOffers";
import { readOffer } from "@/app/lib/offerInput";
import { shopChanged } from "@/app/lib/shopData";

const fail = (error, status = 400) => NextResponse.json({ success: false, error }, { status });

// Shoppers get live home page offers. Admins can ask for everything with ?all=1.
export async function GET(request) {
  try {
    const all = new URL(request.url).searchParams.get("all");
    if (all) {
      const denied = await denyUnlessAdmin();
      if (denied) return denied;
    }
    await dbConnect();
    const offers = all
      ? await Offer.find().sort({ createdAt: -1 }).lean()
      : (await getLiveOffers()).filter((offer) => offer.showOnHome);
    return NextResponse.json({ success: true, offers });
  } catch (error) {
    return failure(error);
  }
}

async function save(request, isEdit) {
  let offer;
  let id = null;
  try {
    const body = await readJson(request);
    offer = readOffer(body);
    if (isEdit) {
      id = objectId(body.id, "Offer");
    }
  } catch (error) {
    return fail(error.message);
  }
  try {
    await dbConnect();
    if (offer.code && (await Offer.exists({ code: offer.code, ...(id ? { _id: { $ne: id } } : {}) }))) {
      return fail("Another offer already uses this code.");
    }
    const saved = id
      ? await Offer.findByIdAndUpdate(id, offer, { new: true, runValidators: true })
      : await Offer.create(offer);
    shopChanged();
    return saved ? NextResponse.json({ success: true, offer: saved }) : fail("Offer not found.", 404);
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request) {
  return (await denyUnlessAdmin()) || save(request, false);
}

export async function PUT(request) {
  return (await denyUnlessAdmin()) || save(request, true);
}

export async function DELETE(request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    const id = objectId((await readJson(request)).id, "Offer");
    await dbConnect();
    const removed = await Offer.findByIdAndDelete(id);
    shopChanged();
    return removed ? NextResponse.json({ success: true }) : fail("Offer not found.", 404);
  } catch (error) {
    return failure(error);
  }
}
