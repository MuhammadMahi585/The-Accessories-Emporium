"use client";
import { useEffect, useState } from "react";

// Renders nothing until mounted, so server and browser clocks can't disagree.
export default function Countdown({ endsAt, className = "" }) {
  const [now, setNow] = useState(null);

  useEffect(() => {
    if (!endsAt) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (!endsAt || !now) return null;
  const left = Math.floor((new Date(endsAt).getTime() - now) / 1000);
  if (left <= 0) return <span className={className}>Ended</span>;

  const days = Math.floor(left / 86400);
  const two = (value) => String(value).padStart(2, "0");
  const clock = `${two(Math.floor((left % 86400) / 3600))}:${two(Math.floor((left % 3600) / 60))}:${two(left % 60)}`;
  return <span className={`tabular-nums ${className}`}>Ends in {days > 0 ? `${days} ${days === 1 ? "day" : "days"} ` : ""}{clock}</span>;
}
