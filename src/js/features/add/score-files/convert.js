/** Transforme une partition MusicXML (MuseScore et autres logiciels) en ABC. */
import { guessRhythm, readComposer, readTitle } from "./heading.js";
import { writeMelody } from "./melody.js";
import { listChildren } from "./xml.js";

/** `fileName` sert de titre si la partition n'en a pas. */
export function convertMusicXml(xml, fileName) {
  const score = parseScore(xml);
  const part = score.querySelector("part");
  if (!part) throw new Error("Partition vide.");
  const { body, key, meter, dottedShare } = writeMelody(listChildren(part, "measure"));
  const title = readTitle(score, fileName);
  const composer = readComposer(score);
  const rhythm = guessRhythm(title, meter, dottedShare);
  const lines = [
    "X:1",
    `T:${title}`,
    composer && `C:${composer}`,
    rhythm && `R:${rhythm}`,
    `M:${meter}`,
    "L:1/8",
    `K:${key}`,
    body,
  ];
  return `${lines.filter(Boolean).join("\n")}\n`;
}

function parseScore(xml) {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  if (document.querySelector("parsererror")) throw new Error("Fichier XML illisible.");
  const score = document.querySelector("score-partwise");
  if (score) return score;
  if (document.querySelector("score-timewise")) {
    throw new Error("Format MusicXML « timewise » non pris en charge.");
  }
  throw new Error("Ce n’est pas une partition MusicXML.");
}
