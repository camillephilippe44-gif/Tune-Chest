/**
 * Capo et transposition d'une chanson. Les accords enregistrés sont toujours les accords entendus ;
 * avec un capo, on lit et on écrit des positions.
 *
 * `shift` : `{ semitones, spelling }`. Les accords affichés sont `semitones` plus bas que les vrais.
 */
import { getNoteNumber, transposeChord } from "../../shared/music/chord-names.js";
import { transposeKeyName } from "../../shared/music/transpose-abc.js";
import { joinLines, listLineStarts } from "./lyrics-model.js";
import { CHORD_IN_TEXT, getPartTitle, hasChordInText, isChord, isChordLine } from "./song-text.js";
import { getCapo } from "./capo-use.js";
import { getTransposition } from "./view-settings.js";

const FLAT = "f";
const SHARP = "s";
/** Tonalités majeures qui s'écrivent avec des bémols : fa, si♭, mi♭, la♭, ré♭. */
const FLAT_KEYS = [5, 10, 3, 8, 1];
const NOTE_NAMES = { do: "C", ré: "D", re: "D", mi: "E", fa: "F", sol: "G", la: "A", si: "B" };
const KEY = /^\s*(do|ré|re|mi|fa|sol|la|si|[A-G])\s*([#♯b♭]?)\s*(m(?:in(?:eur|or)?)?(?![a-z]))?/i;

const toSharp = (sign) => (sign === "♯" ? "#" : sign && "b");

/** Tonalité écrite dans les infos (Am, Do, Ré m, Sol mineur…) en accord : « Am », « C », « Dm ». */
export function readKeyChord(key) {
  const match = KEY.exec(String(key || ""));
  if (!match) return null;
  const [, name, sign, minor] = match;
  const root = NOTE_NAMES[name.toLowerCase()] || name.toUpperCase();
  return root + (sign === "#" ? sign : toSharp(sign)) + (minor ? "m" : "");
}

/** Bémols ou dièses, selon la tonalité d'arrivée. */
export function chooseSpelling(keyChord, semitones) {
  const [, root, minor] = /^([A-G][#b]?)(m?)$/.exec(keyChord || "") || [];
  if (!root) return null;
  const note = (((getNoteNumber(root) + semitones) % 12) + 12) % 12;
  const major = minor ? (note + 3) % 12 : note;
  if (FLAT_KEYS.includes(major)) return FLAT;
  return major ? SHARP : null;
}

export function getShift(song) {
  return getSetShift(getCapo(song) - getTransposition(song), song.key);
}

const FRENCH_KEY = /^\s*(do|ré|re|mi|fa|sol|la|si)/i;
/** Tonalité que je joue : elle suit la transposition et le capo. */
export function getPlayedKey(song) {
  const { semitones, spelling } = getShift(song);
  const key = String(song.key || "").trim();
  if (!semitones || !key) return key;
  if (!FRENCH_KEY.test(key)) return transposeKeyName(key, -semitones);
  return transposeChord(readKeyChord(key), -semitones, spelling);
}

/** Infos telles que je joue la chanson : tonalité jouée, et capo seulement s'il est mis. */
export const getPlayedSong = (song) => ({
  ...song,
  key: getPlayedKey(song),
  capo: getCapo(song),
});

/** Écart pour un capo connu, dans la tonalité `key`. */
export function getSetShift(semitones, key) {
  const spelling = semitones ? chooseSpelling(readKeyChord(key), -semitones) : null;
  return { semitones, spelling };
}

export const toShown = (text, { semitones, spelling }) => transposeText(text, -semitones, spelling);
export const toReal = (text, { semitones, spelling }) => transposeText(text, semitones, spelling);

/** Accord seul. Ce qui n'est pas un accord (N.C., |, x2…) reste tel quel. */
export function transposeWord(word, semitones, spelling) {
  const isTransposable = semitones && /^\(?[A-G]/.test(word) && isChord(word.replace(/[()]/g, ""));
  if (!isTransposable) return word;
  return word.replace(/[^()]+/, (chord) =>
    transposeChord(chord.replace(/♯/g, "#").replace(/♭/g, "b"), semitones, spelling),
  );
}

/** Accords entre crochets, et lignes d'accords (en gardant les colonnes). */
export function transposeText(text, semitones, spelling) {
  if (!semitones) return text;
  return String(text)
    .split("\n")
    .map((line) => transposeLine(line, semitones, spelling))
    .join("\n");
}

function transposeLine(line, semitones, spelling) {
  if (getPartTitle(line)) return line;
  if (!isChordLine(line) || line.includes("[")) {
    return line.replace(
      CHORD_IN_TEXT,
      (match, chord) => `[${transposeWord(chord, semitones, spelling)}]`,
    );
  }
  let result = "";
  for (const { 0: word, index } of line.matchAll(/\S+/g)) {
    result = result.padEnd(index);
    if (result && !/\s$/.test(result)) result += " ";
    result += transposeWord(word, semitones, spelling);
  }
  return result;
}

/** Transpose un modèle de paroles en gardant la mise en forme de chaque lettre. */
export function transposeLyrics(model, semitones, spelling) {
  const lines = model.text.split("\n");
  const starts = listLineStarts(lines);
  return joinLines(
    lines.map((line, index) => {
      const formats = model.formats.slice(starts[index], starts[index] + line.length);
      const text = transposeLine(line, semitones, spelling);
      return {
        text,
        formats: text === line ? formats : moveFormats(line, text, formats),
        alignment: model.alignments[index],
      };
    }),
  );
}

/** Les accords n'ont pas de format ; les paroles entre eux gardent le leur. */
function moveFormats(line, newText, formats) {
  if (!hasChordInText(line)) return Array(newText.length).fill("");
  const newChords = newText.match(CHORD_IN_TEXT);
  const moved = [];
  let copied = 0;
  [...line.matchAll(CHORD_IN_TEXT)].forEach((match, index) => {
    moved.push(...formats.slice(copied, match.index), ...Array(newChords[index].length).fill(""));
    copied = match.index + match[0].length;
  });
  return [...moved, ...formats.slice(copied)];
}
