/**
 * Paroles écrites sous les notes d'une chanson. Elles sont gardées à part de la mélodie
 * (`song.abl`) : on peut corriger une note ou changer le nombre de mesures par ligne sans y toucher.
 * Un trait d'union coupe un mot en syllabes, « _ » tient la syllabe sur une note de plus ; une ligne
 * vide sépare deux couplets. Calcul pur.
 */
import { getHeadEnd } from "../../../shared/abc/measures.js";
import { removeChords } from "../song-text.js";

const LYRICS_LINES = /^w:.*(?:\n|$)/gm;
const NOT_MUSIC = /^\s*(?:[A-Za-z]:|%|$)/;
/** Tout ce qui contient des lettres sans être une note : textes, ornements, petites notes, champs. */
const NOT_NOTES = /%.*$|"[^"]*"|![^!\s|]*!|\{[^}]*\}|\[[A-Za-z]:[^\]]*\]/g;
const CHORD = /\[[^\]\d][^\]]*\]/g;
const NOTE = /[A-Ga-g]/g;
const HOLD = "_";
const VERSE_BREAK = /\n[ \t]*\n+/;

/** Notes d'une ligne de musique ; un accord compte pour une, un silence pour rien. */
export const countNotes = (line) =>
  (line.replace(NOT_NOTES, "").replace(CHORD, "C").match(NOTE) || []).length;

/** « A-ma-zing grace _ » → `["A-", "ma-", "zing", "grace", "_"]`. */
export const splitSyllables = (text) =>
  String(text || "")
    .replace(/[|*\\]/g, " ")
    .replace(/_/g, " _ ")
    .split(/\s+/)
    .flatMap((word) => word.match(/[^-]+-?/g) || []);

const joinSyllables = (syllables) =>
  syllables
    .map((syllable) => (syllable.endsWith("-") ? syllable : `${syllable} `))
    .join("")
    .replace(new RegExp(` ${HOLD}`, "g"), HOLD)
    .trim();

/** Couplets : une liste de syllabes pour chacun. */
export const listVerses = (text) =>
  String(text || "")
    .trim()
    .split(VERSE_BREAK)
    .map(splitSyllables)
    .filter((syllables) => syllables.length);

/** Partition avec ses paroles, réparties sous chaque ligne de musique. */
export function addLyrics(abc, text) {
  const verses = listVerses(text);
  if (!verses.length) return abc;
  const headEnd = getHeadEnd(abc);
  let done = 0;
  const lines = abc
    .slice(headEnd)
    .split("\n")
    .flatMap((line) => {
      if (NOT_MUSIC.test(line)) return [line];
      const end = done + countNotes(line);
      const lyrics = verses.map((verse) => `w: ${joinSyllables(verse.slice(done, end)) || "*"}`);
      done = end;
      return [line, ...lyrics];
    });
  return abc.slice(0, headEnd) + lines.join("\n");
}

/** Sépare la mélodie des paroles d'un ABC venu d'ailleurs : `{ abc, lyrics }`. */
export function separateLyrics(abc) {
  const lines = (abc.match(LYRICS_LINES) || []).map((line) => line.slice(2).trim());
  return { abc: abc.replace(LYRICS_LINES, ""), lyrics: lines.join("\n") };
}

/** Premier couplet des paroles de la chanson, sans accords : une base à couper en syllabes. */
export function getFirstVerse(lyrics) {
  const verses = String(lyrics || "")
    .replace(/\r/g, "")
    .split(VERSE_BREAK)
    .map((verse) =>
      verse
        .split("\n")
        .map((line) => removeChords(line).trim())
        .filter((line) => line && !line.startsWith("#"))
        .join("\n"),
    );
  return verses.find(Boolean) || "";
}
