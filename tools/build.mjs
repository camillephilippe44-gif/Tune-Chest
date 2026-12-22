/**
 * Assemble l'application prête à publier : src/ (le code) + channels/<canal>/ (nom et icônes du canal).
 *
 * Usage : node tools/build.mjs [public|beta] [dossier de sortie]
 * Par défaut : canal beta, dossier dist/ (jamais versionné).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CHANNELS = ["public", "beta"];
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const [channel = "beta", output = path.join(ROOT, "dist")] = process.argv.slice(2);
const outputDir = path.resolve(output);

if (!CHANNELS.includes(channel)) {
  console.error(`Canal inconnu : ${channel} (attendu : ${CHANNELS.join(" ou ")})`);
  process.exit(1);
}
if (ROOT === outputDir || ROOT.startsWith(outputDir + path.sep)) {
  console.error("Le dossier de sortie ne peut pas contenir le projet.");
  process.exit(1);
}

fs.mkdirSync(outputDir, { recursive: true });
if (path.basename(outputDir) === "dist") {
  for (const entry of fs.readdirSync(outputDir)) {
    fs.rmSync(path.join(outputDir, entry), { recursive: true });
  }
}
fs.cpSync(path.join(ROOT, "src"), outputDir, { recursive: true });
fs.cpSync(path.join(ROOT, "channels", channel), outputDir, { recursive: true });
console.log(`Canal ${channel} assemblé dans ${outputDir}`);
