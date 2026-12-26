import axios from "axios";

let request = null;
let loadedAt = 0;
// The header's search and menu share one copy of the product list, loaded on first use.
export function shopList() {
  // Prices and stock change, so the copy is only kept for a minute.
  if (Date.now() - loadedAt > 60000) {
    request = null;
    loadedAt = Date.now();
  }
  request ||= axios.get("/api/products").then(({ data }) => data.data).catch((error) => {
    request = null;
    throw error;
  });
  return request;
}
