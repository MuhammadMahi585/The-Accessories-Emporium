import { ApiError, failure, readJson } from "@/app/lib/api";
import { askModel, codeReader, pieces, readChat } from "@/app/lib/assistant";
import { getCatalog } from "@/app/lib/catalog";
import dbConnect from "@/app/lib/db";
import { getLiveOffers } from "@/app/lib/liveOffers";
import { addressOf, limit } from "@/app/lib/rateLimit";
import { readQuery } from "@/app/lib/search";

export const maxDuration = 40;

// Answers a question from the shop's own products and rules, a few words at a time.
// Each line sent is {"text"}, {"product"}, {"again"} (start over) or {"failed"}. With any error the chat window gives its built-in answer instead.
export async function POST(request) {
  try {
    if (!process.env.GEMINI_API_KEY) throw new ApiError("The chat is not switched on.", 503);
    const chat = readChat((await readJson(request)).messages);
    const who = addressOf(request);
    await limit("chat", who, 15, 10);
    await limit("chat day", who, 60, 1440);
    await dbConnect();
    const [{ products: all }, offers] = await Promise.all([getCatalog(), getLiveOffers()]);
    if (!all) throw new ApiError("The products did not load.", 503);
    // Products above the customer's budget are left out, so they can't be recommended by mistake.
    const { max } = readQuery(chat.at(-1).text);
    const products = max === null ? all : all.filter((item) => item.salePrice <= max);

    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 30000);
    let body;
    try {
      body = await askModel(chat, { products, offers, max }, stop.signal);
    } catch (error) {
      clearTimeout(timer);
      if (error instanceof ApiError) throw error;
      console.error("Chat service did not answer:", error.name);
      throw new ApiError("The chat is not answering.", 503);
    }
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (value) => controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`));
        const write = async (source) => {
          const read = codeReader(products);
          const pass = ({ text, products: found }) => {
            if (text) send({ text });
            for (const product of found) send({ product });
          };
          for await (const piece of pieces(source)) pass(read(piece));
          pass(read("", true));
        };
        try {
          try {
            await write(body);
          } catch (error) {
            if (stop.signal.aborted) throw error;
            // The service sometimes drops out halfway. One more try usually works.
            console.error("Chat answer was cut off, trying again:", error.message);
            send({ again: true });
            await write(await askModel(chat, { products, offers, max }, stop.signal));
          }
        } catch (error) {
          if (!stop.signal.aborted) console.error("Chat answer was cut off:", error.message);
          try { send({ failed: true }); } catch {}
        } finally {
          clearTimeout(timer);
          try { controller.close(); } catch {}
        }
      },
      // The visitor closed the page, so the rest is not needed.
      cancel() {
        clearTimeout(timer);
        stop.abort();
      },
    });
    return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" } });
  } catch (error) {
    return failure(error);
  }
}
