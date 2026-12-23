/**
 * Assemble l'application prête à publier : src/ (le code) + channels/<canal>/ (nom et icônes du canal).
 *
 * - Écran converti (dossier avec un index.js) : ses modules et ses gabarits HTML deviennent un seul fichier.
 *   Un script `.worker.js` ou `.worklet.js`, qui tourne dans un fil à part, y est joint comme du texte ;
 *   de même le script et le style d'une page que l'appli exporte (`.page.js`, `.page.css`).
 * - Ancien code (scripts classiques) : compressé fichier par fichier, sans changer les noms partagés.
 * - index.html : annonce sa version, et l'ajoute aux adresses de ses fichiers (`?v=tc-v612`), pour ne
 *   jamais mélanger deux versions quand GitHub Pages garde d'anciennes copies (ADR 0006).
 * - vendor/ (bibliothèques tierces) et data/ : copiés tels quels.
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
const ENTRY_NAME = "index.js";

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

function listFiles(directory) {
  return fs
    .readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
}

/** Range les fichiers de src/js : points d'entrée, scripts classiques, et modules (déjà dans un point d'entrée). */
function classifyScripts() {
  const scripts = listFiles(path.join(SRC, "js"));
  const entries = scripts.filter((file) => path.basename(file) === ENTRY_NAME);
  const moduleDirs = [path.join(SRC, "js", "shared"), ...entries.map((file) => path.dirname(file))];
  const isModule = (file) => moduleDirs.some((directory) => file.startsWith(directory + path.sep));
  return {
    entries,
    classic: scripts.filter((file) => file.endsWith(".js") && !isModule(file)),
    styles: scripts.filter((file) => file.endsWith(".css") && !file.endsWith(".page.css")),
  };
}

async function buildScripts(outputDir) {
  const { entries, classic, styles } = classifyScripts();
  const output = { outbase: SRC, outdir: outputDir };
  await Promise.all([
    esbuild.build({
      ...COMMON_OPTIONS,
      ...output,
      entryPoints: entries,
      bundle: true,
      format: "iife",
      loader: {
        ".html": "text",
        ".worker.js": "text",
        ".worklet.js": "text",
        ".page.js": "text",
        ".page.css": "text",
      },
    }),
    esbuild.build({ ...COMMON_OPTIONS, ...output, entryPoints: classic }),
    esbuild.build({ ...COMMON_OPTIONS, ...output, entryPoints: styles }),
  ]);
}

function readVersion() {
  const source = fs.readFileSync(path.join(SRC, "js", "legacy", "00-version.js"), "utf8");
  const match = /APPV="(tc-v\d+)",APPL="([^"]+)"/.exec(source);
  if (!match) throw new Error("Version introuvable dans 00-version.js");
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
  const scriptsDir = path.join(SRC, "js");
  fs.cpSync(SRC, outputDir, { recursive: true, filter: (file) => file !== scriptsDir });
  fs.cpSync(path.join(ROOT, "channels", channel), outputDir, { recursive: true });
  await buildScripts(outputDir);
  stampPage(outputDir);
  console.log(`Canal ${channel} assemblé dans ${outputDir}`);
}

await main();
