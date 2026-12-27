/**
 * Garde ensemble la fiche d'un morceau et l'en-tête de son ABC : `T:` titre, `R:` rythme,
 * `C:` compositeur, `K:` tonalité. Les tonalités des parties vont dans un commentaire, que les
 * autres logiciels ignorent : « %keys: Bb maj / F maj ».
 */
import { normalizeKey, readComposer, readPartKeys } from "../../core/tunes/read-tunes.js";
import { cleanTitle } from "../../core/tunes/titles.js";
import { isCorrected, signCorrection } from "./corrections.js";
import { respellAbc } from "./transpose-abc.js";
import { listPartKeys } from "./tune-keys.js";

const UNKNOWN = "?";
const PART_KEYS = "%keys";

export function readField(abc, letter) {
  const match = new RegExp(`^${letter}:[ \\t]*(.*)$`, "m").exec(abc || "");
  return match ? match[1].trim() : "";
}

/** Remplace le champ, l'ajoute avant `K:`, ou le retire si la valeur est vide. */
export function writeField(abc, letter, value) {
  const line = new RegExp(`^${letter}:.*(?:\\n|$)`, "m");
  const text = value ? `${letter}:${value}\n` : "";
  if (line.test(abc)) return abc.replace(line, () => text);
  return abc.replace(/^K:/m, () => `${text}K:`);
}

export function setRhythm(tune, rhythm) {
  tune.rhythm = rhythm;
  if (tune.abc && rhythm !== UNKNOWN) tune.abc = writeField(tune.abc, "R", rhythm);
}

export function setComposer(tune, composer) {
  tune.comp = composer;
  if (tune.abc) tune.abc = writeField(tune.abc, "C", composer);
}

/** Écrit la tonalité et celles des parties. Les notes entendues ne changent pas. */
export function writeKeys(tune) {
  if (!tune.abc) return;
  const wasCorrected = isCorrected(tune);
  const keys = tune.pk ? listPartKeys(tune) : [];
  const abc = respell(tune);
  tune.abc = writeField(abc, PART_KEYS, keys.length > 1 ? ` ${keys.join(" / ")}` : "");
  if (wasCorrected) signCorrection(tune);
}

function respell({ abc, key }) {
  try {
    return respellAbc(abc, key);
  } catch (error) {
    console.warn("Tonalité non écrite dans l’ABC", error);
    return abc;
  }
}

/** Le texte ABC a été changé à la main : la fiche reprend ce qui a changé dans l'en-tête. */
export function readChangedFields(tune, former) {
  const isChanged = (letter) => readField(former, letter) !== readField(tune.abc, letter);
  const title = cleanTitle(readField(tune.abc, "T"));
  if (isChanged("T") && title) {
    tune.ot ||= tune.title;
    tune.title = title;
  }
  const rhythm = readField(tune.abc, "R").toLowerCase();
  if (isChanged("R") && rhythm) tune.rhythm = rhythm;
  if (isChanged("C")) tune.comp = readComposer(tune.abc);
  const key = normalizeKey(readField(tune.abc, "K"));
  if (isChanged("K") && key !== UNKNOWN) tune.key = key;
  if (isChanged(PART_KEYS)) {
    delete tune.pk;
    Object.assign(tune, readPartKeys(tune.abc, tune.key));
  }
}
