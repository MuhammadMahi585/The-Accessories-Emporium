// Every price shown or charged comes from here, so the shop, cart and checkout always agree.
export const MAX_PERCENT = 90;

const time = (value) => (value ? new Date(value).getTime() : null);

export function isLive(offer, now = Date.now()) {
  if (!offer || offer.active === false) return false;
  const starts = time(offer.startsAt);
  const ends = time(offer.endsAt);
  return (!starts || starts <= now) && (!ends || ends > now);
}

export function coversProduct(offer, product) {
  if (offer.scope === "category") return offer.category === product.category;
  if (offer.scope === "products") {
    return (offer.products || []).some((id) => String(id) === String(product._id));
  }
  return true;
}

// The biggest single discount wins. Discounts never add up.
export function priceProduct(product, offers = [], now = Date.now()) {
  const candidates = [];
  const ownEnds = time(product.discountEndsAt);

  if (product.discountPercent > 0 && (!ownEnds || ownEnds > now)) {
    candidates.push({ percent: product.discountPercent, endsAt: product.discountEndsAt || null, title: "" });
  }
  for (const offer of offers) {
    if (!offer.code && offer.kind === "percent" && isLive(offer, now) && coversProduct(offer, product)) {
      candidates.push({ percent: offer.value, endsAt: offer.endsAt || null, title: offer.title });
    }
  }

  const best = candidates.sort((a, b) => b.percent - a.percent)[0];
  const percent = Math.min(best?.percent || 0, MAX_PERCENT);

  return {
    listPrice: product.price,
    salePrice: percent ? Math.round(product.price * (1 - percent / 100)) : product.price,
    offPercent: percent,
    offerTitle: percent ? best.title : "",
    offerEndsAt: percent ? best.endsAt : null,
  };
}

export const withPrice = (product, offers, now) => ({ ...product, ...priceProduct(product, offers, now) });

const normaliseCode = (code) => String(code || "").trim().toUpperCase();

// items: [{ product, quantity }]
export function quoteCart(items, offers = [], code = "", now = Date.now()) {
  const lines = items
    .filter((item) => item.product)
    .map(({ product, quantity }) => {
      const units = Math.max(1, Math.floor(Number(quantity) || 1));
      const price = priceProduct(product, offers, now);
      return { product, quantity: units, ...price, lineTotal: price.salePrice * units };
    });

  const listTotal = lines.reduce((sum, line) => sum + line.listPrice * line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const wanted = normaliseCode(code);

  let coupon = null;
  let couponError = "";

  if (wanted) {
    const offer = offers.find((entry) => normaliseCode(entry.code) === wanted);
    // Codes skip items that are already discounted.
    const eligible = offer
      ? lines.filter((line) => !line.offPercent && coversProduct(offer, line.product)).reduce((sum, line) => sum + line.lineTotal, 0)
      : 0;

    if (!offer || !isLive(offer, now)) couponError = "This code is not valid or has expired.";
    else if (subtotal < (offer.minOrder || 0)) couponError = `Spend Rs. ${offer.minOrder.toLocaleString("en-US")} or more to use this code.`;
    else if (!eligible) couponError = "This code doesn't apply to the items in your cart. Items already on sale are excluded.";
    else {
      const raw = offer.kind === "amount" ? offer.value : Math.round((eligible * Math.min(offer.value, MAX_PERCENT)) / 100);
      coupon = { code: wanted, title: offer.title, discount: Math.min(raw, eligible, subtotal - 1) };
    }
  }

  return {
    lines,
    listTotal,
    subtotal,
    savings: listTotal - subtotal,
    coupon,
    couponError,
    total: subtotal - (coupon?.discount || 0),
  };
}
