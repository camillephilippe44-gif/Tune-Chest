/** Bouton « 🎼 Exporter en MusicXML ». */
import { getShownAbc, readScore } from "../../../shared/legacy-scores.js";
import { notify } from "../../../shared/legacy.js";
import { saveTextFile } from "../../../shared/save-file.js";
import { writeMusicXml } from "./score.js";

const NOT_IN_FILE_NAMES = /[^\wÀ-ÿ -]/g;
const MAX_NAME_LENGTH = 60;

export async function exportMusicXml(tunes, label) {
  const scores = tunes
    .filter(({ abc }) => abc)
    .map((tune) => getShownAbc(tune, { hasChords: true }));
  if (!scores.length) {
    notify("Pas de partition à exporter.");
    return;
  }
  try {
    await saveTextFile(
      `${getFileName(label)}.musicxml`,
      writeMusicXml(scores.map(readScore).filter(Boolean), label),
    );
  } catch (error) {
    console.warn("Export MusicXML impossible", error);
    notify("Export MusicXML impossible.");
  }
}

const getFileName = (label) =>
  label.replace(NOT_IN_FILE_NAMES, "").trim().slice(0, MAX_NAME_LENGTH) || "partition";
