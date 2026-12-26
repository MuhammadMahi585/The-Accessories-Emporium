"use client";
import { useState } from "react";
import axios from "axios";
import { useAuth } from "@/app/context/AuthContext";
import { useStore } from "@/app/context/StoreContext";

export function Stars({ value }) {
  const full = Math.round(value);
  return (
    <span role="img" aria-label={`${value.toFixed(1)} out of 5`} className="tracking-wide text-[#a86400]">
      {"★".repeat(full)}<span className="text-[#c9c9c4]">{"★".repeat(5 - full)}</span>
    </span>
  );
}

export default function Reviews({ productId, reviews, onSaved }) {
  const { auth } = useAuth();
  const { notify } = useStore();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await axios.post("/api/reviews", { productId, rating, comment });
      setComment("");
      notify("Thanks, your review is live.");
      onSaved();
    } catch (problem) {
      setError(problem.response?.data?.error || "Your review wasn't saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section id="reviews" className="scroll-mt-32">
      <h2 className="display text-3xl">Reviews</h2>
      <div className="mt-6 grid gap-10 md:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-6">
          {!reviews.length && <p className="text-[var(--ink-soft)]">No reviews yet.</p>}
          {reviews.map((review) => (
            <article key={review._id} className="border-b border-[var(--line)] pb-6">
              <p className="flex flex-wrap items-center gap-x-3"><Stars value={review.rating} /><strong>{review.name}</strong><span className="text-[15px] text-[var(--ink-soft)]">{new Date(review.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })}</span></p>
              {review.comment && <p className="mt-2 max-w-prose break-words">{review.comment}</p>}
            </article>
          ))}
        </div>
        {auth.isAuthenticated ? (
          <form onSubmit={submit} className="flex h-fit flex-col gap-4 rounded-3xl bg-[var(--surface-2)] p-6">
            <h3 className="text-xl font-bold">Write a review</h3>
            <label className="flex flex-col gap-1.5">Rating
              <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="h-11 rounded-md border border-[#8a8a86] bg-white px-3 text-base">
                {[5, 4, 3, 2, 1].map((stars) => <option key={stars} value={stars}>{stars} {stars === 1 ? "star" : "stars"}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">Comment
              <textarea rows={4} maxLength={600} value={comment} onChange={(event) => setComment(event.target.value)} className="rounded-md border border-[#8a8a86] bg-white p-3 text-base" />
            </label>
            {error && <p role="alert" className="text-[var(--sale)]">{error}</p>}
            <button type="submit" disabled={saving} className="brand-button h-11 rounded-full font-semibold">{saving ? "Saving" : "Post review"}</button>
          </form>
        ) : (
          <p className="text-[var(--ink-soft)]">Customers can review a product after it has been delivered.</p>
        )}
      </div>
    </section>
  );
}
