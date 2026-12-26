"use client";
import { useState } from "react";
import axios from "axios";
import { fitFile } from "@/app/lib/fitFile";
import { framesFromVideo, SPIN_FRAMES } from "@/app/lib/spinFrames";

const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });

export default function SpinUploader({ value = [], onChange }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const pick = async (event) => {
    const files = [...event.target.files];
    event.target.value = "";
    if (!files.length) return;
    setError("");
    try {
      const video = files.find((file) => file.type.startsWith("video/"));
      setStatus(video ? "Reading the video" : "Preparing photos");
      const frames = video ? await framesFromVideo(video) : files.sort(byName);
      if (frames.length < 8) throw new Error("Choose at least 8 photos, taken evenly around the product.");
      if (frames.length > 72) throw new Error("Choose 72 photos or fewer.");

      const urls = [];
      for (const file of frames) {
        setStatus(`Uploading ${urls.length + 1} of ${frames.length}`);
        const form = new FormData();
        form.append("file", await fitFile(file));
        const { data } = await axios.post("/api/upload", form);
        urls.push(data.url);
      }
      onChange(urls);
    } catch (problem) {
      setError(problem.response?.data?.error || problem.message || "The upload didn't finish. Please try again.");
    } finally {
      setStatus("");
    }
  };

  return (
    <div className="mt-3 rounded-2xl bg-[var(--surface-2)] p-4">
      <p className="font-semibold">360° view{value.length > 0 && `: ${value.length} photos`}</p>
      <p className="mt-1 text-[var(--ink-soft)]">Choose one short video of the product making a full turn, or {SPIN_FRAMES} photos in order.</p>
      {value.length > 0 && <img src={value[0]} alt="First 360 photo" className="mt-2 h-16 w-16 rounded border border-[var(--line)] bg-white object-contain" />}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className={`inline-flex h-10 items-center rounded-md border border-[var(--ink)] bg-white px-3 font-semibold ${status ? "opacity-60" : "cursor-pointer"} focus-within:outline-3 focus-within:outline-[var(--ring)]`}>
          {status || (value.length ? "Replace" : "Add 360° view")}
          <input type="file" multiple accept="video/*,image/jpeg,image/png,image/webp" disabled={Boolean(status)} onChange={pick} className="sr-only" />
        </label>
        {value.length > 0 && !status && <button type="button" onClick={() => onChange([])} className="h-10 px-2 font-semibold underline">Remove</button>}
      </div>
      {error && <p role="alert" className="mt-2 text-[var(--sale)]">{error}</p>}
    </div>
  );
}
