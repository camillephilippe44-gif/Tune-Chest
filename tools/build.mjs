/**
 * Assemble l'application prête à publier : src/ (le code) + channels/<canal>/ (nom et icônes du canal).
 *
 * - Écrans (js/main.js) et styles (css/main.css) : tous les modules, gabarits HTML et feuilles de style
 *   deviennent un seul programme et une seule feuille.
 * - Un script `.worker.js` ou `.worklet.js`, qui tourne dans un fil à part, y est joint comme du
 *   texte ; de même le script et le style d'une page que l'appli exporte (`.page.js`, `.page.css`).
 * - index.html : annonce sa version, et l'ajoute aux adresses de ses fichiers (`?v=tc-v612`), pour ne
 *   jamais mélanger deux versions quand GitHub Pages garde d'anciennes copies (ADR 0006).
 * - vendor/ (bibliothèques tierces) : copié tel quel.
 *
 * Usage : node tools/build.mjs [public|beta] [dossier de sortie]
 * Par défaut : canal beta, dossier dist/ (jamais versionné).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const CHANNELS = ["public", "beta"];
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
/** Programme, style, et petit script à part qui recharge une page pas à jour avant tout le reste. */
const ENTRY_POINTS = ["js/main.js", "css/main.css", "js/features/fresh-page/index.js"];

/** Le plus ancien Safari visé : esbuild n'écrit rien que cette version ne comprendrait pas. */
const COMMON_OPTIONS = { target: "safari15", charset: "utf8", minify: true, sourcemap: true };

function parseArguments() {
  const [channel = "beta", output = path.join(ROOT, "dist")] = process.argv.slice(2);
  const outputDir = path.resolve(output);
  if (!CHANNELS.includes(channel)) {
    throw new Error(`Canal inconnu : ${channel} (attendu : ${CHANNELS.join(" ou ")})`);
  }
  if (ROOT === outputDir || ROOT.startsWith(outputDir + path.sep)) {
    throw new Error("Le dossier de sortie ne peut pas contenir le projet.");
  }
  return { channel, outputDir };
}

/** Crée le dossier de sortie ; vide seulement dist/, qui appartient à cet outil. */
function prepareOutput(outputDir) {
  fs.mkdirSync(outputDir, { recursive: true });
  if (outputDir !== path.join(ROOT, "dist")) return;
  for (const entry of fs.readdirSync(outputDir)) {
    fs.rmSync(path.join(outputDir, entry), { recursive: true });
  }
}

async function buildScripts(outputDir) {
  await esbuild.build({
    ...COMMON_OPTIONS,
    outbase: SRC,
    outdir: outputDir,
    entryPoints: ENTRY_POINTS.map((name) => path.join(SRC, name)),
    bundle: true,
    format: "iife",
    loader: {
      ".html": "text",
      ".worker.js": "text",
      ".worklet.js": "text",
      ".page.js": "text",
      ".page.css": "text",
    },
  });
}

function readVersion() {
  const source = fs.readFileSync(path.join(SRC, "js", "version.js"), "utf8");
  const match = /VERSION_CODE = "(tc-v\d+)";[^"]*VERSION_LABEL = "([^"]+)"/.exec(source);
  if (!match) throw new Error("Version introuvable dans version.js");
  return { code: match[1], label: match[2] };
}

/** `APPV="…"` est aussi ce que lisent les applis déjà installées pour annoncer une nouvelle version. */
function stampPage(outputDir) {
  const { code, label } = readVersion();
  const file = path.join(outputDir, "index.html");
  const emptyMeta = '<meta name="app-version" content="">';
  const page = fs.readFileSync(file, "utf8");
  if (!page.includes(emptyMeta)) throw new Error("Balise app-version introuvable dans index.html");
  const stamped = page
    .replace(emptyMeta, `<meta name="app-version" content='APPV="${code}",APPL="${label}"'>`)
    .replace(/(<(?:script src|link rel="stylesheet" href)="(?!https?:)[^"?]+)"/g, `$1?v=${code}"`);
  fs.writeFileSync(file, stamped);
}

async function main() {
  const { channel, outputDir } = parseArguments();
  prepareOutput(outputDir);
  const built = ["js", "css", "data"].map((name) => path.join(SRC, name));
  fs.cpSync(SRC, outputDir, { recursive: true, filter: (file) => !built.includes(file) });
  fs.cpSync(path.join(ROOT, "channels", channel), outputDir, { recursive: true });
  await buildScripts(outputDir);
  stampPage(outputDir);
  console.log(`Canal ${channel} assemblé dans ${outputDir}`);
}

await main();
