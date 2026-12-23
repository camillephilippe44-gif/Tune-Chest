/** Ajoute une base de morceaux depuis des fichiers ABC, ou l'archive .zip de Norbeck. */
import { parseAbc } from "../../../shared/legacy-search.js";
import { normalizeTitle } from "../../../shared/legacy.js";
import { replaceTunes } from "../tunes.js";
import { unzipTexts } from "./unzip.js";

const UNKNOWN_SOURCE = "Autre base";

/** Chaque base déjà présente est remplacée. Rend le nombre de morceaux. */
export async function importAbcFiles(files) {
  const records = [];
  for (const file of files) {
    for (const text of await readTexts(file)) {
      for (const { src, title, rhythm, key, abc } of parseAbc(text)) {
        const source = src || UNKNOWN_SOURCE;
        const k = `${source}|${records.length}`;
        records.push({ k, src: source, title, n: normalizeTitle(title), rhythm, key, abc });
      }
    }
  }
  if (!records.length) throw new Error("vide");
  await replaceTunes(records, [...new Set(records.map(({ src }) => src))]);
  return records.length;
}

async function readTexts(file) {
  const buffer = await file.arrayBuffer();
  if (!/\.zip$/i.test(file.name)) return [new TextDecoder().decode(buffer)];
  return unzipTexts(buffer, (name) => /\.abc$/i.test(name));
}
