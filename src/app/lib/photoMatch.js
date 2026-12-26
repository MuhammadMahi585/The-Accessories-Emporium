// The makers' own websites. Their photos come first.
const MAKERS = /(^|\.)(a4tech|bloody|logitech|logitechg|logi|redragon\w*|hyperx|kingston|sandisk|westerndigital|samsung|transcend-info|razer|corsair|hp|dell|lenovo|asus|msi|tp-link|tendacn|jbl|sony|anker|seagate|crucial|lexar|adata)\.(com|net|cn|com\.pk|org)$/i;
// Numbers that describe a product but don't name it, such as "7.1" or "1000 DPI".
const DETAILS = /\b\d+\.\d+\b|\b\d+\s*(dpi|hz|khz|ghz|mm|cm|m|w|rpm|ft|keys?|ms|v|mah)\b/gi;

const wordsOf = (value) => String(value).toLowerCase().split(/[^a-z\d]+/).filter(Boolean);

// True when the photo's title or address has every number in the product's name, so a G213 photo never passes for a G413.
export function sameModel(name, photo) {
  const wanted = wordsOf(name.replace(DETAILS, " "));
  const codes = wanted.filter((word) => /\d/.test(word) && word !== "a4tech");
  let address = photo.url;
  try {
    address = decodeURIComponent(photo.url);
  } catch {}
  const seen = new Set([...wordsOf(photo.title), ...wordsOf(address)]);
  // "FG-10" and "FG10" are the same.
  const joined = [photo.title, address].map((value) => wordsOf(value).join(" ").replace(/([a-z]) (\d)/g, "$1$2").replace(/(\d) ([a-z])/g, "$1$2")).join(" ").split(" ");
  const has = (word) => seen.has(word) || (word.length > 2 && joined.includes(word));
  const names = wanted.filter((word) => word.length > 2 && !codes.includes(word));
  const known = names.filter(has).length;
  return codes.every(has) && (codes.some((word) => word.length > 2) ? !names.length || known > 0 : known >= Math.ceil(names.length * 0.6) && known > 0);
}

export function rankPhotos(name, photos) {
  const score = (photo) => (photo.match ? 4 : 0) + (MAKERS.test(photo.site) ? 2 : 0) + (Math.min(photo.width, photo.height) >= 600 ? 1 : 0);
  return photos.map((photo) => ({ ...photo, match: sameModel(name, photo) })).map((photo, index) => ({ photo, index })).sort((a, b) => score(b.photo) - score(a.photo) || a.index - b.index).map(({ photo }) => photo);
}
