import { ImageResponse } from "next/og";
import { STORE, STORE_NAME } from "./lib/store";

export const alt = `${STORE_NAME}, computer accessories in ${STORE.city}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 80, background: "#0c0c0d", color: "#fff", position: "relative" }}>
        <div style={{ position: "absolute", right: -120, top: -120, width: 560, height: 560, borderRadius: 280, background: "#ffd21f", display: "flex" }} />
        <div style={{ fontSize: 140, letterSpacing: -5, display: "flex" }}>{STORE_NAME}</div>
        <div style={{ fontSize: 44, marginTop: 12, display: "flex" }}>{`Computer accessories, ${STORE.street}, ${STORE.city}`}</div>
      </div>
    ),
    size,
  );
}
