"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FiMessageCircle, FiX } from "react-icons/fi";
import { answer } from "@/app/lib/answers";
import { photoOf, productHref, rupees, thumb } from "@/app/lib/format";
import { HELP } from "@/app/lib/help";
import { shopList } from "@/app/lib/shopList";

const ASK = ["Which headset is best under Rs. 8,000?", "Show me a cheap wireless mouse", "Which keyboard is good for gaming?", ...[1, 2, 7].map((index) => HELP[index][0])];

// Reads the answer as it is written. False means there is none, and the built-in answers are used.
async function stream(messages, show) {
  let got = false;
  try {
    const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages }) });
    if (!response.ok || !response.body) return false;
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines.filter(Boolean)) {
        const part = JSON.parse(line);
        if (part.again) got = false;
        if (part.text?.trim() || part.product) got = true;
        show(part);
      }
    }
  } catch {}
  return got;
}

export default function StoreAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([]);
  const end = useRef(null);
  const field = useRef(null);
  const toggle = useRef(null);

  // Loaded only when the chat is opened, so it never slows a page down.
  useEffect(() => {
    if (open) shopList().catch(() => {});
  }, [open]);
  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [messages, busy]);

  const ask = async (question) => {
    const text = question.trim();
    if (!text || busy) return;
    const asked = [...messages, { mine: true, text }];
    setMessages(asked);
    setInput("");
    setBusy(true);
    const list = shopList().catch(() => []);
    const reply = { text: "", products: [] };
    const show = (part) => {
      if (part.again) Object.assign(reply, { text: "", ids: [] });
      if (part.failed && reply.text) reply.text = `${reply.text.trim()} … The answer was cut off. Please ask again.`.trim();
      if (part.text) reply.text += part.text;
      if (part.product) reply.ids = [...new Set([...(reply.ids || []), part.product])].slice(0, 4);
      setMessages([...asked, { ...reply }]);
    };
    const answered = await stream(asked.map((message) => ({ mine: message.mine === true, text: message.text })), show);
    const products = await list;
    if (answered) setMessages([...asked, { ...reply, products: (reply.ids || []).map((id) => products.find((item) => item._id === id)).filter(Boolean) }]);
    else setMessages([...asked, answer(text, products)]);
    setBusy(false);
    // Phones keep their keyboard closed, so the answer stays in view.
    if (window.matchMedia("(pointer: fine)").matches) field.current?.focus();
  };
  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };

  return (
    <>
      {open && (
        <section aria-label="Ask Beat" onKeyDown={(event) => event.key === "Escape" && close()} className="fixed inset-x-2 bottom-20 z-[60] flex max-h-[min(560px,calc(100dvh-6rem))] flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-2xl sm:left-auto sm:right-4 sm:w-[400px]">
          <div className="flex items-center justify-between bg-[var(--ink)] py-2 pl-5 pr-2 text-white">
            <h2 className="text-lg font-bold">Ask Beat</h2>
            <button type="button" aria-label="Close" onClick={close} className="flex h-11 w-11 items-center justify-center text-xl"><FiX /></button>
          </div>
          <div aria-live="polite" aria-busy={busy} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
            {!messages.length && <p>Ask about a product, delivery or paying, in English, Urdu or Roman Urdu.</p>}
            {messages.map((message, index) => (
              <div key={index} className={`max-w-[88%] rounded-2xl px-4 py-3 [overflow-wrap:anywhere] ${message.mine ? "self-end bg-[var(--ink)] text-white" : "self-start bg-[var(--surface-2)]"}`}>
                <p dir="auto" className="whitespace-pre-line">{message.text.trim()}</p>
                {message.products?.map((item) => (
                  <Link key={item._id} href={productHref(item)} onClick={() => setOpen(false)} className="mt-2 flex items-center gap-3 rounded-xl bg-white p-2 hover:ring-2 hover:ring-[var(--ink)]">
                    <img src={thumb(photoOf(item), 128)} alt="" className="h-14 w-14 shrink-0 object-contain" />
                    <span className="min-w-0"><strong className="block leading-snug">{item.name}</strong>{rupees(item.salePrice)}{item.stock > 0 ? "" : ", out of stock"}</span>
                  </Link>
                ))}
                {message.link && <Link href={message.link.href} onClick={() => setOpen(false)} className="mt-2 block font-semibold underline underline-offset-4">{message.link.label}</Link>}
              </div>
            ))}
            {busy && messages.at(-1)?.mine && <p className="self-start rounded-2xl bg-[var(--surface-2)] px-4 py-3">One moment</p>}
            {!messages.length && <div className="flex flex-wrap gap-2">
              {ASK.map((question) => <button key={question} type="button" onClick={() => ask(question)} className="min-h-11 rounded-full border border-[var(--line)] px-4 text-left text-[15px] font-semibold hover:border-[var(--ink)]">{question}</button>)}
            </div>}
            <div ref={end} />
          </div>
          <form onSubmit={(event) => { event.preventDefault(); ask(input); }} className="flex gap-2 border-t border-[var(--line)] p-3 pb-2">
            <input ref={field} aria-label="Your question" placeholder="Type your question" maxLength={300} value={input} onChange={(event) => setInput(event.target.value)} className="h-11 min-w-0 flex-1 rounded-full border border-[#8a8a86] px-4 text-base" />
            <button type="submit" className="brand-button h-11 rounded-full px-5 font-semibold disabled:opacity-60" disabled={busy}>Ask</button>
          </form>
          <p className="px-4 pb-3 text-[14px] leading-snug text-[var(--ink-soft)]">For ages 18 and over. AI answers can be wrong. Don't type private details. <Link href="/help" onClick={() => setOpen(false)} className="underline underline-offset-2">How it works</Link></p>
        </section>
      )}
      <button ref={toggle} type="button" aria-expanded={open} aria-label="Ask Beat" onClick={() => setOpen(!open)} className="chat-button brand-button fixed bottom-4 right-3 z-[60] flex h-14 items-center gap-2 rounded-full border border-white/25 px-4 font-semibold shadow-lg sm:bottom-5 sm:right-4 sm:px-5">
        <FiMessageCircle className="text-2xl" /><span className="max-lg:hidden">Ask Beat</span>
      </button>
    </>
  );
}
