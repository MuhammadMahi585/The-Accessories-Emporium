"use client";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { toneFor } from "@/app/lib/format";
import { canMakeVideo, makeProductVideo } from "@/app/lib/productVideo";

// Films the product, uploads the video and attaches it to the product.
export async function createVideo(product, { stage, onProgress } = {}) {
  const photos = [...new Set([product.displayImage, ...(product.images || [])].filter(Boolean))];
  const file = await makeProductVideo({ photo: photos[0], backPhoto: photos[1], name: product.name, tone: toneFor(product.category), stage, onProgress });
  const form = new FormData();
  form.append("file", file);
  const { data } = await axios.post("/api/upload", form);
  await axios.put("/api/products/editProduct", { id: product._id, videoUrl: data.url });
  return data.url;
}
const reason = (error) => error.response?.data?.message || error.message || "The video was not made. Please try again.";

export function VideoButton({ product, onDone }) {
  const stage = useRef(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const [possible, setPossible] = useState(true);
  useEffect(() => setPossible(canMakeVideo()), []);

  const run = async (job) => {
    setError("");
    try {
      await job();
      onDone();
    } catch (problem) {
      setError(reason(problem));
    } finally {
      setProgress(null);
    }
  };
  const make = () => {
    setProgress(0);
    run(() => createVideo(product, { stage: stage.current, onProgress: setProgress }));
  };
  const remove = () => run(() => axios.put("/api/products/editProduct", { id: product._id, videoUrl: "" }));

  return (
    <div className="mt-3 rounded-2xl bg-[var(--surface-2)] p-4">
      <p className="font-semibold">3D video</p>
      <div ref={stage} className={`mt-2 aspect-square overflow-hidden rounded-md bg-[#0c0c0d] ${progress === null ? "hidden" : ""}`} />
      {product.videoUrl && progress === null && <video src={product.videoUrl} controls muted loop playsInline preload="metadata" className="mt-2 aspect-square w-full rounded-md bg-[#0c0c0d]" />}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" disabled={progress !== null || !possible} onClick={make} className="h-10 rounded-md border border-[var(--ink)] bg-white px-3 font-semibold disabled:border-[var(--line)] disabled:text-[var(--ink-soft)]">
          {progress !== null ? (progress < 100 ? `Filming ${progress}%` : "Saving") : product.videoUrl ? "Make it again" : "Make 3D video"}
        </button>
        {product.videoUrl && progress === null && <button type="button" onClick={remove} className="h-10 px-2 font-semibold underline">Remove</button>}
      </div>
      {!possible && <p className="mt-2">This browser can't record video. Use Chrome or Edge.</p>}
      {error && <p role="alert" className="mt-2 text-[var(--sale)]">{error}</p>}
    </div>
  );
}

export function AllVideos({ products, onDone }) {
  const stage = useRef(null);
  const stopped = useRef(false);
  const [state, setState] = useState(null);
  const [result, setResult] = useState(null);
  const todo = products.filter((product) => !product.videoUrl && (product.displayImage || product.images?.[0]));

  useEffect(() => () => { stopped.current = true; }, []);
  if (!todo.length && !state && !result) return null;

  const start = async () => {
    stopped.current = false;
    setResult(null);
    const list = [...todo];
    const failed = [];
    let made = 0;
    for (const [index, product] of list.entries()) {
      if (stopped.current) break;
      setState({ index: index + 1, total: list.length, name: product.name });
      try {
        await createVideo(product, { stage: stage.current });
        made += 1;
      } catch (problem) {
        failed.push(`${product.name}: ${reason(problem)}`);
        // A hidden page would fail every remaining video in the same way.
        if (document.hidden) break;
      }
    }
    setState(null);
    setResult({ made, failed });
    onDone();
  };

  return (
    <section className="flex flex-wrap items-center gap-5 rounded-2xl bg-[#0c0c0d] p-5 text-white sm:p-6">
      <div ref={stage} className={`h-32 w-32 shrink-0 overflow-hidden rounded-md bg-[#0c0c0d] ${state ? "" : "hidden"}`} />
      <div className="min-w-0 flex-1 basis-64">
        <h2 className="text-xl font-bold">3D videos</h2>
        <p role="status" className="text-white/85">
          {state ? `Filming ${state.index} of ${state.total}: ${state.name}. Keep this page open and in front.` : todo.length ? `${todo.length} ${todo.length === 1 ? "product has" : "products have"} no video yet. Each one takes about 10 seconds.` : "Every product with a photo has a video."}
        </p>
        {result && <p className="mt-1 text-[15px]">{result.made} made{result.failed.length ? `, ${result.failed.length} not made` : ""}.</p>}
        {result?.failed.length > 0 && <ul role="alert" className="mt-1 list-disc pl-5 text-[#ff9a94]">{result.failed.map((line) => <li key={line}>{line}</li>)}</ul>}
      </div>
      {state
        ? <button type="button" onClick={() => { stopped.current = true; }} className="h-12 rounded-full bg-white px-6 font-semibold text-[#111]">Stop after this one</button>
        : todo.length > 0 && <button type="button" onClick={start} className="h-12 rounded-full bg-[var(--sun)] px-6 font-bold text-[#111] hover:bg-white">Make {todo.length === 1 ? "the video" : `all ${todo.length} videos`}</button>}
    </section>
  );
}
