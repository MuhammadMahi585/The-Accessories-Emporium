"use client";
import { useState } from "react";
import axios from "axios";
import { FiSearch } from "react-icons/fi";

export default function PhotoFinder({ name, onPick }) {
  const [photos, setPhotos] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const ready = name?.trim().length >= 3;

  const search = async () => {
    setBusy("search");
    setError("");
    try {
      const { data } = await axios.get("/api/photos", { params: { q: name.trim() } });
      setPhotos(data.photos);
    } catch (problem) {
      setError(problem.response?.data?.message || "Photo search didn't work. Please try again.");
    } finally {
      setBusy("");
    }
  };
  const pick = async (photo) => {
    setBusy(photo.url);
    setError("");
    try {
      const { data } = await axios.post("/api/photos", { url: photo.url });
      onPick(data.url);
      setPhotos(null);
    } catch (problem) {
      setError(problem.response?.data?.message || "That photo didn't save. Choose a different one.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mt-3 rounded-2xl bg-[var(--surface-2)] p-4">
      <p className="font-semibold">Find a photo by name</p>
      <p className="mt-1 text-[var(--ink-soft)]">Pick the photo that matches your exact model. Use photos from the maker, or ones you are allowed to use.</p>
      <button type="button" disabled={!ready || Boolean(busy)} onClick={search} className="mt-2 inline-flex h-10 items-center gap-2 rounded-md border border-[var(--ink)] bg-white px-3 font-semibold disabled:border-[var(--line)] disabled:text-[var(--ink-soft)]">
        <FiSearch />{busy === "search" ? "Searching" : ready ? "Find photos" : "Type the product name first"}
      </button>
      {error && <p role="alert" className="mt-2 text-[var(--sale)]">{error}</p>}
      {photos && !photos.length && <p className="mt-2">No photos found. Add the brand and model number to the name.</p>}
      {photos?.length > 0 && (
        <div className="mt-3 grid max-h-96 grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2 overflow-y-auto p-0.5">
          {photos.map((photo) => (
            <button key={photo.url} type="button" disabled={Boolean(busy)} onClick={() => pick(photo)} title={photo.title} className="min-w-0 rounded-md border border-[var(--line)] bg-white p-1.5 text-left hover:border-[var(--ink)] disabled:opacity-60">
              <img src={photo.preview} alt={photo.title} loading="lazy" referrerPolicy="no-referrer" className="h-24 w-full object-contain" />
              <span className="mt-1 block truncate text-xs">{busy === photo.url ? "Saving" : photo.site}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
