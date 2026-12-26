// Loads a product photo and cuts away plain white or empty edges, so the product fills its box.
export function loadPhoto(url, max = 900) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const image = new Image();
    const timer = setTimeout(() => resolve(null), 8000);
    image.crossOrigin = "anonymous";
    image.onerror = () => { clearTimeout(timer); resolve(null); };
    image.onload = () => {
      clearTimeout(timer);
      try {
        resolve(trim(image, max));
      } catch {
        resolve(null);
      }
    };
    // A separate address keeps the browser from reusing a copy it saved without cross-site permission.
    image.src = /^https?:/.test(url) ? `${url}${url.includes("?") ? "&" : "?"}box=1` : url;
  });
}

function trim(image, max) {
  const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round((image.naturalWidth || max) * scale));
  const height = Math.max(1, Math.round((image.naturalHeight || max) * scale));
  const full = document.createElement("canvas");
  full.width = width;
  full.height = height;
  const brush = full.getContext("2d", { willReadFrequently: true });
  brush.fillStyle = "#fff";
  brush.fillRect(0, 0, width, height);
  brush.drawImage(image, 0, 0, width, height);
  const { data } = brush.getImageData(0, 0, width, height);

  let left = width, right = -1, top = height, bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4;
      if (data[at] > 244 && data[at + 1] > 244 && data[at + 2] > 244) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  // A blank photo, or one that is nearly full already, stays as it is.
  if (right - left < width * 0.1 || bottom - top < height * 0.1) return full;
  const pad = Math.round(Math.max(right - left, bottom - top) * 0.03);
  left = Math.max(0, left - pad);
  top = Math.max(0, top - pad);
  right = Math.min(width, right + pad + 1);
  bottom = Math.min(height, bottom + pad + 1);
  const cut = document.createElement("canvas");
  cut.width = right - left;
  cut.height = bottom - top;
  cut.getContext("2d").drawImage(full, left, top, cut.width, cut.height, 0, 0, cut.width, cut.height);
  return cut;
}
