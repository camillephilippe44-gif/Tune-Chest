/** Lit un fichier de partition (.abc, .musicxml, .mxl) et rend son texte ABC. */
import { convertMusicXml } from "./convert.js";
import { openZip } from "./unzip.js";

const MUSESCORE = /\.(mscz|mscx)$/;
const COMPRESSED = /\.mxl$/;
const MUSIC_XML = /\.(musicxml|xml)$/;
const MUSIC_XML_START = /^\s*(<\?xml|<!DOCTYPE score|<score-partwise)/;
const NOT_A_SCORE = /\.(pdf|png|jpe?g|mid|midi|mp3|wav)$/;
const ARCHIVE_INDEX = "META-INF/container.xml";

/** Échoue avec une explication si le fichier ne contient pas de partition lisible. */
export async function readScoreFile(file) {
  const { name = "" } = file;
  const type = name.toLowerCase();
  if (MUSESCORE.test(type)) {
    throw new Error(
      `« ${name} » est un fichier MuseScore natif. Dans MuseScore : Fichier → Exporter →` +
        " MusicXML, puis importe le fichier .mxl ou .musicxml obtenu.",
    );
  }
  if (COMPRESSED.test(type)) {
    return convertMusicXml(await readCompressed(await file.arrayBuffer()), name);
  }
  const text = await file.text();
  if (MUSIC_XML.test(type) || MUSIC_XML_START.test(text)) return convertMusicXml(text, name);
  if (NOT_A_SCORE.test(type)) {
    throw new Error(
      `« ${name} » : format non pris en charge ici.` +
        " Utilise un fichier .abc, .musicxml ou .mxl.",
    );
  }
  return text;
}

/** Un fichier .mxl est une archive : son sommaire dit où est la partition. */
async function readCompressed(buffer) {
  const archive = openZip(buffer);
  const index = await archive.readText(ARCHIVE_INDEX);
  const announced = /full-path="([^"]+)"/.exec(index || "")?.[1];
  const isScore = (name) => !name.startsWith("META-INF/") && MUSIC_XML.test(name.toLowerCase());
  const name = archive.names.includes(announced) ? announced : archive.names.find(isScore);
  if (!name) throw new Error("Pas de partition MusicXML dans ce fichier.");
  return archive.readText(name);
}
