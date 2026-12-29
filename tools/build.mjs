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
 * - ReelMate Band et ReelMate Teach : le même programme, dans band/ et teach/, avec le nom, les
 *   icônes et le QR code de channels/<canal>/band/ et teach/ (ADR 0008).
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
/**
 * Programme, style, service worker, et deux petits scripts à part, exécutés avant tout le reste :
 * page pas à jour à recharger, bords de l'écran.
 */
const ENTRY_POINTS = [
  "js/main.js",
  "css/main.css",
  "js/features/fresh-page/index.js",
  "js/features/screen-edges/index.js",
  "sw.js",
];

/** Icônes propres à un canal : iOS garde l'ancienne en mémoire si le nom du fichier ne change pas. */
const CHANNEL_ICONS = {
  public: {},
  beta: {
    '<link rel="icon" href="icon-192-3.png"': '<link rel="icon" href="icon-b1-192.png"',
    '"apple-touch-icon-3.png"': '"apple-touch-icon-b1.png"',
  },
};

/** Applis à part, chacune dans son dossier ; `color` : bord de l'écran au démarrage. */
const APPS = [
  {
    folder: "band",
    name: "ReelMate Band",
    color: "#0b6b67",
    title: "ReelMate Band, l’appli des groupes de musique",
    summary: "Agenda, répertoire, setlists et mode Live, partagés entre musiciens.",
  },
  {
    folder: "teach",
    name: "ReelMate Teach",
    color: "#6a3d9a",
    title: "ReelMate Teach, l’appli des cours de musique",
    summary: "Une fiche par élève : morceaux travaillés, devoirs, vidéos et questions.",
  },
];
const isAppFolder = (name) => APPS.some(({ folder }) => folder === name);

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
      ".svg": "dataurl",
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
function writePage(outputDir, channel) {
  const { code, label } = readVersion();
  const file = path.join(outputDir, "index.html");
  const emptyMeta = '<meta name="app-version" content="" />';
  const page = compactPage(fs.readFileSync(file, "utf8"));
  if (!page.includes(emptyMeta)) throw new Error("Balise app-version introuvable dans index.html");
  const stamped = page
    .replace(emptyMeta, `<meta name="app-version" content='APPV="${code}",APPL="${label}"' />`)
    .replace(/(<(?:script src|link rel="stylesheet" href)="(?!https?:)[^"?]+)"/g, `$1?v=${code}"`);
  const entries = Object.entries(CHANNEL_ICONS[channel]);
  fs.writeFileSync(
    file,
    entries.reduce((text, [icon, ownIcon]) => text.replace(icon, ownIcon), stamped),
  );
}

/** Les commentaires et les retours à la ligne entre deux balises ne servent qu'à la lisibilité. */
const compactPage = (page) => page.replace(/<!-- [\s\S]*? -->/g, "").replace(/>\s*\n\s*</g, "><");

/** Même programme que ReelMate, sans les plans du code (.map), déjà dans le sien. */
function writeApp(outputDir, channel, app) {
  const target = path.join(outputDir, app.folder);
  for (const name of fs.readdirSync(outputDir).filter((entry) => !isAppFolder(entry))) {
    fs.cpSync(path.join(outputDir, name), path.join(target, name), {
      recursive: true,
      filter: (file) => !file.endsWith(".map"),
    });
  }
  fs.cpSync(path.join(ROOT, "channels", channel, app.folder), target, { recursive: true });
  const file = path.join(target, "index.html");
  fs.writeFileSync(file, nameApp(fs.readFileSync(file, "utf8"), channel, app));
}

function nameApp(page, channel, { folder, name, color, title, summary }) {
  const address = "https://camillephilippe44-gif.github.io/Tune-Chest/";
  const setMeta = (key, value) => [
    new RegExp(`(<meta\\s+(?:name|property)="${key}"\\s+content=")[^"]*"`),
    `$1${value}"`,
  ];
  const changes = [
    [/<title>[^<]*/, `<title>${name}`],
    setMeta("description", summary),
    setMeta("og:site_name", name),
    setMeta("og:title", title),
    setMeta("og:description", summary),
    setMeta("og:url", `${address}${folder}/`),
    setMeta("og:image", `${address}${folder}/icon-512-3.png`),
    setMeta("apple-mobile-web-app-title", name),
    setMeta("theme-color", color),
    // Les icônes de Band et Teach gardent le même nom dans la version de test.
    ...Object.entries(CHANNEL_ICONS[channel]).map(([icon, ownIcon]) => [ownIcon, icon]),
  ];
  return changes.reduce((text, [found, replacement]) => {
    if (text.search(found) < 0) throw new Error(`Introuvable dans index.html : ${found}`);
    return text.replace(found, replacement);
  }, page);
}

async function main() {
  const { channel, outputDir } = parseArguments();
  prepareOutput(outputDir);
  const built = ["js", "css", "data", "sw.js"].map((name) => path.join(SRC, name));
  fs.cpSync(SRC, outputDir, { recursive: true, filter: (file) => !built.includes(file) });
  const channelDir = path.join(ROOT, "channels", channel);
  fs.cpSync(channelDir, outputDir, {
    recursive: true,
    filter: (file) => !isAppFolder(path.relative(channelDir, file)),
  });
  await buildScripts(outputDir);
  writePage(outputDir, channel);
  for (const app of APPS) writeApp(outputDir, channel, app);
  console.log(`Canal ${channel} assemblé dans ${outputDir}`);
}

await main();
