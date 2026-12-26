// Cuts a product out of a photo with a plain background and works out how thick each part should be.
// Returns null when the background is not plain, or when the photo shows a square box or packet.
const GRID = 200;
// How deep each kind of product is, and how far its edge curves, as a part of its longest side.
const SHAPES = { mouse: [0.11, 0.24], headset: [0.075, 0.1], keyboard: [0.03, 0.012] };
const OTHER = [0.07, 0.1];
// These are sold in a packet, and the packet is what their photos show.
const PACKED = ["usb", "ssd"];

const load = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    const timer = setTimeout(() => reject(new Error("The photo took too long.")), 12000);
    image.crossOrigin = "anonymous";
    image.onload = () => { clearTimeout(timer); resolve(image); };
    image.onerror = () => { clearTimeout(timer); reject(new Error("The photo did not load.")); };
    // A separate address keeps the browser from reusing a copy it saved without cross-site permission.
    image.src = /^https?:/.test(url) ? `${url}${url.includes("?") ? "&" : "?"}box=1` : url;
  });

// 1 for the product, 0 for the background.
function maskOf(data, width, height) {
  const size = width * height;
  const edge = [];
  for (let x = 0; x < width; x += 1) edge.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y += 1) edge.push(y * width, y * width + width - 1);
  const mask = new Uint8Array(size);
  if (edge.filter((at) => data[at * 4 + 3] < 20).length > edge.length * 0.6) {
    for (let at = 0; at < size; at += 1) mask[at] = data[at * 4 + 3] > 120 ? 1 : 0;
    return mask;
  }
  const middle = [0, 1, 2].map((part) => edge.map((at) => data[at * 4 + part]).sort((a, b) => a - b)[edge.length >> 1]);
  const away = (at) => Math.max(...middle.map((value, part) => Math.abs(data[at * 4 + part] - value)));
  if (edge.filter((at) => away(at) < 24).length < edge.length * 0.8) return null;

  // Background is whatever can be reached from the edge, plus large plain areas closed in by the product.
  const group = new Uint8Array(size);
  const stack = new Int32Array(size);
  const flood = (starts, limit) => {
    let count = 0;
    let read = 0;
    for (const at of starts) if (!group[at] && away(at) < limit) { group[at] = 1; stack[count++] = at; }
    while (read < count) {
      const at = stack[read++];
      const x = at % width;
      for (const next of [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
        if (next < 0 || next >= size || group[next] || away(next) >= limit) continue;
        group[next] = 1;
        stack[count++] = next;
      }
    }
    return count;
  };
  flood(edge, 22);
  mask.fill(1);
  for (let at = 0; at < size; at += 1) if (group[at]) mask[at] = 0;
  for (let at = 0; at < size; at += 1) {
    if (group[at] || away(at) >= 5) continue;
    const count = flood([at], 5);
    if (count > size * 0.012) for (let index = 0; index < count; index += 1) mask[stack[index]] = 0;
  }
  return mask;
}

// The size of the largest piece. Many loose pieces mean the photo was not cut out well.
function biggest(mask, width) {
  const seen = new Uint8Array(mask.length);
  let most = 0;
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || seen[start]) continue;
    const stack = [start];
    let count = 0;
    seen[start] = 1;
    while (stack.length) {
      const at = stack.pop();
      const x = at % width;
      count += 1;
      for (const next of [x > 0 ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
        if (next >= 0 && mask[next] && !seen[next]) { seen[next] = 1; stack.push(next); }
      }
    }
    most = Math.max(most, count);
  }
  return most;
}

export async function cutout(url, kind) {
  if (PACKED.includes(kind)) return null;
  const image = await load(url);
  const scale = Math.min(1, 900 / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.round(image.naturalWidth * scale);
  const height = Math.round(image.naturalHeight * scale);
  if (width < 40 || height < 40) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const brush = canvas.getContext("2d", { willReadFrequently: true });
  brush.drawImage(image, 0, 0, width, height);
  const pixels = brush.getImageData(0, 0, width, height);
  const mask = maskOf(pixels.data, width, height);
  if (!mask) return null;

  let left = width, right = -1, top = height, bottom = -1, area = 0;
  for (let at = 0; at < mask.length; at += 1) {
    if (!mask[at]) continue;
    const x = at % width;
    const y = (at / width) | 0;
    area += 1;
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  const wide = right - left + 1;
  const tall = bottom - top + 1;
  if (area < width * height * 0.03) return null;
  if (!["keyboard", "mouse"].includes(kind) && area / (wide * tall) > (kind === "headset" ? 0.72 : 0.82)) return null;
  if (biggest(mask, width) < area * 0.6) return null;

  // The outline fades over a few pixels, so it does not look cut with scissors.
  for (let at = 0; at < mask.length; at += 1) {
    const x = at % width;
    let near = 0;
    if (mask[at]) for (let down = -2; down <= 2; down += 1) for (let across = -2; across <= 2; across += 1) near += x + across >= 0 && x + across < width ? mask[at + down * width + across] || 0 : 0;
    pixels.data[at * 4 + 3] = Math.max(0, Math.min(255, (near / 25 - 0.42) * 640));
  }
  brush.putImageData(pixels, 0, 0);
  const picture = document.createElement("canvas");
  picture.width = wide;
  picture.height = tall;
  picture.getContext("2d").drawImage(canvas, left, top, wide, tall, 0, 0, wide, tall);

  // How far every point is from the outline, on a coarser grid.
  const cell = Math.max(wide, tall) / GRID;
  const columns = Math.ceil(wide / cell) + 3;
  const rows = Math.ceil(tall / cell) + 3;
  const far = new Float32Array(columns * rows);
  for (let row = 1; row < rows - 1; row += 1) {
    for (let column = 1; column < columns - 1; column += 1) {
      const x = Math.round(left + (column - 1) * cell);
      const y = Math.round(top + (row - 1) * cell);
      far[row * columns + column] = x < width && y < height && mask[y * width + x] ? 1e6 : 0;
    }
  }
  const pass = (list, steps) => {
    for (const at of list) if (far[at]) for (const [step, cost] of steps) far[at] = Math.min(far[at], far[at + step] + cost);
  };
  const order = Array.from({ length: far.length }, (_, index) => index);
  pass(order, [[-1, 1], [-columns, 1], [-columns - 1, 1.414], [-columns + 1, 1.414]]);
  pass(order.reverse(), [[1, 1], [columns, 1], [columns + 1, 1.414], [columns - 1, 1.414]]);

  const [depth, curve] = SHAPES[kind] || OTHER;
  const reach = curve * GRID;
  let heights = far.map((value) => {
    const part = Math.min(1, value / reach);
    return Math.sqrt(1 - (1 - part) ** 2) * depth;
  });
  for (let round = 0; round < (kind === "keyboard" ? 3 : 14); round += 1) {
    const before = heights;
    heights = before.map((value, at) => (far[at] ? (value * 4 + before[at - 1] + before[at + 1] + before[at - columns] + before[at + columns]) / 8 : 0));
  }
  return { picture, heights, filled: far, columns, rows, cell: cell / Math.max(wide, tall), wide: wide / Math.max(wide, tall), tall: tall / Math.max(wide, tall) };
}
