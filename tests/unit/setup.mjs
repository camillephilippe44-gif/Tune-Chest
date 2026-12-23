/**
 * Prépare Node à lire les modules de l'appli : un gabarit `.html` importé devient un texte, comme
 * dans tools/build.mjs, et `localStorage` garde ses données en mémoire.
 *
 * Usage : node --import ./tests/unit/setup.mjs --test tests/unit/*.test.mjs
 */
import fs from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith(".html")) return nextLoad(url, context);
    const text = fs.readFileSync(new URL(url), "utf8");
    const source = `export default ${JSON.stringify(text)};`;
    return { format: "module", shortCircuit: true, source };
  },
});

const stored = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  writable: true,
  value: {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, String(value)),
    removeItem: (key) => stored.delete(key),
    clear: () => stored.clear(),
  },
});
