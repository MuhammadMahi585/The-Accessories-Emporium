// Lets the tests load the store's own files directly. Nothing here touches the database or the internet.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const app = new URL("../src/app/", import.meta.url);
const signedIn = new URL("./signed-in.mjs", import.meta.url).href;

// lib/db.js wants an address before it loads. This one leads nowhere.
process.env.MONGODB_URI = "mongodb://127.0.0.1:1/none";

registerHooks({
  resolve(name, context, next) {
    if (/(^@\/app|\.)\/(lib\/)?requireAdmin$/.test(name)) return { url: signedIn, shortCircuit: true };
    if (name === "next/server") return next("next/server.js", context);
    if (name === "next/cache") return { url: new URL("./cache.mjs", import.meta.url).href, shortCircuit: true };
    const inside = context.parentURL?.startsWith(app.href);
    const base = name.startsWith("@/app/") ? new URL(name.slice(6), app) : inside && name.startsWith(".") ? new URL(name, context.parentURL) : null;
    if (base && !existsSync(fileURLToPath(base)) && existsSync(`${fileURLToPath(base)}.js`)) return { url: pathToFileURL(`${fileURLToPath(base)}.js`).href, format: "module", shortCircuit: true };
    return next(base ? base.href : name, context);
  },
});
