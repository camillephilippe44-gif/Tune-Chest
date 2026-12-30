/** Fichiers à ouvrir dans une autre appli : ABC et MusicXML. */
import { getShownAbc, readScore } from "../../bridges/scores.js";
import { notify } from "../../bridges/common.js";
import { saveTextFile } from "../../shared/save-file.js";
import { writeMusicXml } from "./musicxml/score.js";

const NOT_IN_FILE_NAMES = /[^\wÀ-ÿ -]/g;
const MAX_NAME_LENGTH = 60;

/** Ma version, avec ses accords. */
export async function exportAbc(tune) {
  const abc = `${getShownAbc(tune, { hasChords: true }).trim()}\n`;
  if (!(await saveTextFile(`${getFileName(tune.title)}.abc`, abc))) {
    notify("Export ABC impossible.");
  }
}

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
