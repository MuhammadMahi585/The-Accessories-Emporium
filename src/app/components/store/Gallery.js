"use client";
import { useMemo, useState } from "react";
import { photoOf, thumb } from "@/app/lib/format";
import ProductModel from "./ProductModel";
import Viewer360 from "./Viewer360";

export default function Gallery({ product }) {
  const photos = useMemo(() => {
    const list = [...new Set([product.displayImage, ...(product.images || [])].filter(Boolean))];
    return list.length ? list : [photoOf(product)];
  }, [product]);
  const has360 = product.spinImages?.length > 1;
  const [mode, setMode] = useState(has360 ? "360" : "3d");
  const [shown, setShown] = useState(0);
  const [zoom, setZoom] = useState(null);

  const spot = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    return `${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`;
  };
  const modes = [["3d", "3D"], ...(product.videoUrl ? [["video", "Video"]] : []), ...(has360 ? [["360", "360°"]] : []), ["zoom", "Zoom"]];

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative h-[420px] overflow-hidden rounded-2xl border border-[var(--line)] bg-white sm:h-[580px]">
        {mode === "360" && <Viewer360 frames={product.spinImages} name={product.name} id={product._id} />}
        {mode === "3d" && <ProductModel product={product} photo={photos[shown]} className="h-full" />}
        {mode === "video" && <video src={product.videoUrl} aria-label={`${product.name} turning around`} autoPlay muted loop playsInline controls className="h-full w-full bg-[#0c0c0d] object-contain" />}
        {mode === "zoom" && (
          <div
            onPointerMove={(event) => event.pointerType === "mouse" && setZoom(spot(event))}
            onPointerLeave={(event) => event.pointerType === "mouse" && setZoom(null)}
            onClick={(event) => event.nativeEvent.pointerType !== "mouse" && setZoom(zoom ? null : spot(event))}
            className="flex h-full cursor-zoom-in items-center justify-center p-8 pt-20"
          >
            <img
              src={photos[shown]}
              alt={product.name}
              data-photo={product._id}
              className="h-full w-full object-contain transition-transform duration-200"
              style={zoom ? { transform: "scale(2)", transformOrigin: zoom } : undefined}
            />
          </div>
        )}
        <div role="group" aria-label="How to view the product" className="absolute left-4 top-4 flex rounded-full bg-[#242427] p-1 text-white">
          {modes.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => { setMode(value); setZoom(null); }} className={`h-10 rounded-full px-4 font-semibold ${mode === value ? "bg-white text-[var(--ink)]" : "hover:bg-white/15"}`}>{label}</button>
          ))}
        </div>
      </div>
      {photos.length > 1 && (
        <div className="no-scrollbar flex gap-3 overflow-x-auto p-1">
          {photos.map((photo, index) => (
            <button
              key={photo}
              type="button"
              aria-label={`Photo ${index + 1}`}
              aria-pressed={["3d", "zoom"].includes(mode) && shown === index}
              onClick={() => { setShown(index); if (!["3d", "zoom"].includes(mode)) setMode("3d"); }}
              className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-md border-2 bg-white p-1.5 ${["3d", "zoom"].includes(mode) && shown === index ? "border-[var(--ink)]" : "border-[var(--line)]"}`}
            >
              <img src={thumb(photo)} alt="" className="max-h-full max-w-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
