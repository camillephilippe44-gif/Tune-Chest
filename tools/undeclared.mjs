/**
 * Cherche les noms utilisés sans être ni déclarés ni importés : un `import` oublié passe la
 * compilation, puis casse l'appli au moment du clic. Lancé par tools/check.py.
 */
import fs from "node:fs";
import path from "node:path";
import { parsers } from "prettier/plugins/acorn";

const ROOT = path.join(import.meta.dirname, "..");
const SOURCE = path.join(ROOT, "src", "js");

/** Fournis par le navigateur, en plus de ceux que Node connaît aussi. */
const BROWSER = new Set(
  `ABCJS addEventListener arguments Audio AudioContext AudioWorkletNode caches
  cancelAnimationFrame createImageBitmap CSS devicePixelRatio document DocumentFragment
  DOMParser DOMPoint Element File FileReader getComputedStyle getSelection history HTMLElement
  HTMLInputElement HTMLLinkElement HTMLMediaElement HTMLScriptElement IDBKeyRange Image
  indexedDB innerHeight innerWidth IntersectionObserver KeyboardEvent lamejs localStorage
  location matchMedia MediaMetadata MediaRecorder MouseEvent MutationObserver Node NodeFilter
  Notification OfflineAudioContext Option Path2D PointerEvent Range removeEventListener
  requestAnimationFrame ResizeObserver RTCPeerConnection screen scrollBy scrollTo scrollX
  scrollY sessionStorage undefined visualViewport window Worker XMLSerializer YT`.split(/\s+/),
);
/** Scripts qui tournent à part, avec leurs propres outils. */
const WORKERS = /\.(worker|worklet|page)\.js$/;

const listFiles = (folder) =>
  fs
    .readdirSync(folder, { recursive: true })
    .filter((name) => name.endsWith(".js") && !path.basename(name).startsWith("._"))
    .map((name) => path.join(folder, name));

/** Noms créés par une déclaration, un paramètre ou une décomposition `{ a, b: [c] }`. */
function listPatternNames(pattern) {
  if (!pattern) return [];
  const { type, name, properties, elements, left, argument, value } = pattern;
  if (type === "Identifier") return [name];
  if (type === "ObjectPattern") return properties.flatMap(listPatternNames);
  if (type === "ArrayPattern") return elements.flatMap(listPatternNames);
  return listPatternNames(left || argument || value);
}

function listDeclaredNames(node) {
  const { type } = node;
  if (/^Import.*Specifier$/.test(type)) return [node.local.name];
  if (type === "VariableDeclarator") return listPatternNames(node.id);
  if (type === "CatchClause") return listPatternNames(node.param);
  if (type.startsWith("Class")) return listPatternNames(node.id);
  if (!type.includes("Function")) return [];
  return [...listPatternNames(node.id), ...node.params.flatMap(listPatternNames)];
}

/** Un nom de propriété, comme `b` dans `a.b` ou `{ b: 1 }`, n'est pas une variable. */
const isPropertyName = (place, parent) =>
  (place === "property" || (place === "key" && !parent.shorthand)) && !parent.computed;

function readNames(node, place, parent, names) {
  if (!node || typeof node !== "object") return names;
  if (Array.isArray(node)) {
    for (const child of node) readNames(child, place, parent, names);
    return names;
  }
  if (typeof node.type !== "string") return names;
  for (const name of listDeclaredNames(node)) names.declared.add(name);
  // `export { a } from "…"` : `a` vient d'un autre fichier.
  if (/^Import.*Specifier$/.test(node.type)) return names;
  if (node.type.startsWith("Export") && node.source) return names;
  if (node.type === "Identifier" && !isPropertyName(place, parent)) names.used.add(node.name);
  if (node.type === "ExportSpecifier") return readNames(node.local, "local", node, names);
  for (const [key, child] of Object.entries(node)) {
    if (key !== "comments" && key !== "label") readNames(child, key, node, names);
  }
  return names;
}

async function listUnknownNames(file) {
  const tree = await parsers.acorn.parse(fs.readFileSync(file, "utf8"), { filepath: file });
  const names = readNames(tree, "", null, { declared: new Set(), used: new Set() });
  return [...names.used].filter(
    (name) => !names.declared.has(name) && !BROWSER.has(name) && !(name in globalThis),
  );
}

const files = listFiles(SOURCE).filter((file) => !WORKERS.test(file));
const unknown = await Promise.all(
  files.map(async (file) =>
    (await listUnknownNames(file)).map((name) => `${path.relative(ROOT, file)} : ${name}`),
  ),
);
const problems = unknown.flat();
for (const problem of problems) console.log(problem);
if (problems.length) process.exitCode = 1;
