import dns from "dns";
import https from "https";
import net from "net";
import { ApiError } from "./api";

const MAX_BYTES = 8 * 1024 * 1024;
const publicV6 = new net.BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const blocked = new net.BlockList();
for (const [address, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]]) blocked.addSubnet(address, bits, "ipv4");
for (const [address, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16]]) blocked.addSubnet(address, bits, "ipv6");

// True only for addresses on the open internet, never for this server or its private network.
export function isPublicAddress(address) {
  const family = net.isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  return family === 6 && publicV6.check(address, "ipv6") && !blocked.check(address, "ipv6");
}

// Checked at the moment of connecting, so a website cannot pass the check and then point elsewhere.
function safeLookup(host, options, done) {
  dns.lookup(host, { all: true }, (error, list) => {
    if (error) return done(error);
    if (!list.length || !list.every(({ address }) => isPublicAddress(address))) return done(new Error("Private address"));
    return options.all ? done(null, list) : done(null, list[0].address, list[0].family);
  });
}

function get(url) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, { lookup: safeLookup, timeout: 8000, headers: { "User-Agent": "Mozilla/5.0 (compatible; ShopPhotoImport/1.0)", Accept: "image/*" } }, (response) => {
      if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
        response.destroy();
        return resolve({ next: new URL(response.headers.location, url).href });
      }
      if (response.statusCode !== 200) {
        response.destroy();
        return reject(new Error(`Status ${response.statusCode}`));
      }
      const parts = [];
      let size = 0;
      response.on("data", (part) => {
        size += part.length;
        if (size > MAX_BYTES) request.destroy(new Error("Too large"));
        else parts.push(part);
      });
      response.on("end", () => resolve({ bytes: Buffer.concat(parts) }));
      response.on("error", reject);
    });
    const stop = setTimeout(() => request.destroy(new Error("Too slow")), 15000);
    request.on("timeout", () => request.destroy(new Error("Too slow")));
    request.on("error", reject);
    request.on("close", () => clearTimeout(stop));
  });
}

export async function fetchPhoto(link) {
  let url = link;
  try {
    for (let hop = 0; hop < 4; hop += 1) {
      const parsed = new URL(url);
      const host = parsed.hostname.replace(/^\[|\]$/g, "");
      if (parsed.protocol !== "https:" || parsed.username || (parsed.port && parsed.port !== "443") || (net.isIP(host) && !isPublicAddress(host))) throw new Error("Address not allowed");
      const result = await get(url);
      if (result.bytes) return result.bytes;
      url = result.next;
    }
    throw new Error("Too many redirects");
  } catch (error) {
    console.warn("Photo import failed:", error.message);
    throw new ApiError("That website would not share the photo. Choose a different one.");
  }
}
