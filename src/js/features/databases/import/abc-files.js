/** Ajoute une base de morceaux depuis des fichiers ABC, ou l'archive .zip de Norbeck. */
import { parseAbc } from "../../../bridges/search.js";
import { normalizeTitle } from "../../../bridges/common.js";
import { replaceTunes } from "../tunes.js";
import { unzipTexts } from "./unzip.js";

const UNKNOWN_SOURCE = "Autre base";

/** Chaque base déjà présente est remplacée. Rend le nombre de morceaux. */
export async function importAbcFiles(files) {
  const records = [];
  for (const file of files) {
    for (const text of await readTexts(file)) records.push(...readRecords(text));
  }
  return store(records);
}
/** Un recueil dont on connaît le nom. */
export const importAbcText = (text, source) => store(readRecords(text, source));

const readRecords = (text, source) =>
  parseAbc(text).map(({ src, title, rhythm, key, abc }) => ({
    ...{ src: source || src || UNKNOWN_SOURCE, title, n: normalizeTitle(title) },
    ...{ rhythm, key, abc },
  }));

async function store(found) {
  const records = found.map((record, index) => ({ k: `${record.src}|${index}`, ...record }));
  if (!records.length) throw new Error("vide");
  await replaceTunes(records, [...new Set(records.map(({ src }) => src))]);
  return records.length;
}

async function readTexts(file) {
  const buffer = await file.arrayBuffer();
  if (!/\.zip$/i.test(file.name)) return [new TextDecoder().decode(buffer)];
  return unzipTexts(buffer, (name) => /\.abc$/i.test(name));
}
