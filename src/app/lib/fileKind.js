// Reads the first bytes of a file to tell what it really is.
export function fileKind(bytes) {
  const ascii = (from, to) => bytes.subarray(from, to).toString("latin1");
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { type: "image/jpeg", extension: "jpg" };
  if (bytes[0] === 0x89 && ascii(1, 8) === "PNG\r\n\x1a\n") return { type: "image/png", extension: "png" };
  if (ascii(0, 5) === "%PDF-") return { type: "application/pdf", extension: "pdf" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { type: "image/webp", extension: "webp" };
  if (ascii(4, 8) === "ftyp" && !/^(avif|heic|heix|mif1)/.test(ascii(8, 12))) return { type: "video/mp4", extension: "mp4", video: true };
  if (bytes.readUInt32BE(0) === 0x1a45dfa3) return { type: "video/webm", extension: "webm", video: true };
  return null;
}
