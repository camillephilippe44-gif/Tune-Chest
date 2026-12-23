/**
 * Accords écrits au stylet, reconnus par l'iPad ou Android. La reconnaissance se trompe souvent de
 * lettre : on cherche l'accord le plus probable, de préférence dans la tonalité du morceau.
 */
import { SAME_CHORD, SILENCE } from "../../../shared/chord-timing.js";
import { last } from "../../../shared/lists.js";
import { MAX_CHORDS } from "./bar-text.js";

const CHORDS =
  /[A-G](?:#|b)?(?:maj|min|mi|dim|aug|sus|add|M|m|°|ø|Δ|\+|-|[0-9])*(?:\/[A-G](?:#|b)?)?[<>^_]*/g;
const KNOWN_TYPES =
  "m|maj7|M7|m7|7|6|m6|9|add9|sus2|sus4|sus|dim7?|°7?|aug|\\+|m7b5|ø7?|Δ7?|5|11|13";
const KNOWN_CHORD = new RegExp(`^[A-G][#b]?(?:${KNOWN_TYPES})?(?:/[A-G][#b]?)?$`);
/** Ce que la reconnaissance a lu → ce que la personne a sans doute écrit. */
const CONFUSIONS = {
  6: ["G", "b"],
  9: ["G"],
  0: ["D", "°"],
  O: ["D", "°"],
  o: ["°", "D"],
  Q: ["D", "G"],
  P: ["D", "F"],
  p: ["D", "b"],
  8: ["B"],
  ß: ["B"],
  R: ["B", "A"],
  H: ["A"],
  4: ["A"],
  Λ: ["A"],
  J: ["G", "F"],
  j: ["G"],
  q: ["G"],
  L: ["C", "E"],
  "(": ["C"],
  "<": ["C"],
  "[": ["C", "E"],
  "€": ["E"],
  é: ["E"],
  è: ["E"],
  ê: ["E"],
  É: ["E"],
  È: ["E"],
  3: ["B", "E"],
  T: ["F", "7"],
  t: ["F", "7"],
  r: ["F", "m"],
  n: ["m"],
  N: ["m"],
  M: ["m"],
  w: ["m"],
  u: ["m"],
  W: ["m"],
  rn: ["m"],
  nn: ["m"],
  z: ["7"],
  Z: ["7"],
  "?": ["7"],
  1: ["/", "7"],
  l: ["/"],
  I: ["/"],
  "|": ["/"],
  "\\": ["/"],
  i: ["/"],
  "=": ["#"],
  s: ["#", "5"],
  S: ["#", "5"],
  h: ["b", "6"],
  k: ["b"],
};
const MAX_GUESSES = 400;
const MAX_CORRECTIONS = 3;
const USUAL_BONUS = 4;
const PLAIN_BONUS = 1;
const CORRECTION_COST = 1.5;

const useMinorSign = (chord) => chord.replace(/^([A-G][#b]?)M(?=$|[<>^_/])/, "$1m");

/**
 * Rend `{ chords, isUnclear }`. `usualChords` : accords de la tonalité ; `unify` ramène les symboles
 * (Δ, ø…) à l'écriture simple.
 */
export function readHandwriting(text, usualChords = [], unify = (chord) => chord) {
  const chords = [];
  let isUnclear = false;
  /** Flèches écrites seules : elles valent pour l'accord d'après. */
  let pending = "";
  for (const word of splitWords(text)) {
    if (/^[/\\]+$/.test(word)) continue;
    if (/^[<>^_]+$/.test(word)) {
      pending += word;
      continue;
    }
    if (/^(%|\.\/\.|·\/·)$/.test(word)) {
      chords.push(SAME_CHORD);
      continue;
    }
    const silence = /^(?:N\.?C\.?|silence|∅|𝄽)([<>^_]*)$/i.exec(word);
    if (silence) chords.push(SILENCE + pending + silence[1]);
    else {
      const found = readWord(word, pending, usualChords, unify);
      if (found) chords.push(...found);
      else isUnclear = true;
    }
    pending = "";
  }
  if (pending && chords.length) chords[chords.length - 1] = last(chords) + pending;
  return {
    chords: chords.slice(0, MAX_CHORDS),
    isUnclear: isUnclear || chords.length > MAX_CHORDS,
  };
}

function splitWords(text) {
  return (
    String(text || "")
      .replace(/♯/g, "#")
      .replace(/♭/g, "b")
      .replace(/(▶|▸|►)/g, ">")
      .replace(/(◀|◂|◄)/g, "<")
      .replace(/(→|->|⇒|=>|⟶|➝|➔)/g, "_")
      .replace(/(←|<-|⇐|<=|⟵)/g, "^")
      .replace(/[|,;]+/g, " ")
      .replace(/\s+\/\s*|\s*\/\s+/g, " ")
      .replace(/[÷]/g, "%")
      .replace(/\s+/g, " ")
      .trim()
      // Type écrit un peu loin de sa lettre : « A m7 » → « Am7 ».
      .replace(/(^|\s)([^\s%<>^_/]{1,2})\s+(m7|m|7|maj7|dim|sus4|sus2)(?=\s|$)/g, "$1$2$3")
      .split(" ")
      .filter(Boolean)
  );
}

/** Accords d'un mot, ou `null`. Des flèches écrites avant l'accord sont remises après lui. */
function readWord(word, pending, usualChords, unify) {
  const leading = /^[<>^_]*/.exec(word)[0];
  let text = word.slice(leading.length) + pending + leading;
  if (/^[a-g]/.test(text)) text = text[0].toUpperCase() + text.slice(1);
  text = useMinorSign(text);
  let found = text.match(CHORDS);
  const isKnown =
    found?.join("") === text &&
    found.every((chord) => KNOWN_CHORD.test(chord.replace(/[<>^_]+$/, "")));
  if (!isKnown) {
    const signs = /[<>^_]*$/.exec(text)[0];
    const guess = guessChord(text.slice(0, text.length - signs.length), usualChords, unify);
    if (guess) {
      text = guess + signs;
      found = [text];
    }
  }
  if (found?.join("") !== text) return null;
  return found.map((chord) =>
    unify(chord.replace(/^([A-G][#b]?)(min|mi|-)(?=$|[0-9<>^_/])/, "$1m")),
  );
}

function guessChord(text, usualChords, unify) {
  if (KNOWN_CHORD.test(text)) return text;
  const usual = new Set(usualChords.map(String));
  let best = null;
  let bestScore = -Infinity;
  for (const { guess, corrections } of listGuesses(text)) {
    const chord = guess.replace(/^([A-G][#b]?)M$/, "$1m");
    if (!KNOWN_CHORD.test(chord)) continue;
    const isUsual = usual.has(unify(chord)) || usual.has(chord);
    const isPlain = /^[A-G][#b]?m?$/.test(chord);
    const score =
      (isUsual ? USUAL_BONUS : 0) + (isPlain ? PLAIN_BONUS : 0) - corrections * CORRECTION_COST;
    if (score <= bestScore) continue;
    bestScore = score;
    best = chord;
  }
  return best;
}

/** Tout ce que le texte peut vouloir dire, avec le nombre de lettres corrigées. */
function listGuesses(text) {
  const guesses = [];
  const explore = (index, guess, corrections) => {
    if (guesses.length > MAX_GUESSES || corrections > MAX_CORRECTIONS) return;
    if (index >= text.length) {
      guesses.push({ guess, corrections });
      return;
    }
    for (const pair of CONFUSIONS[text.slice(index, index + 2)] || []) {
      if (index + 1 < text.length) explore(index + 2, guess + pair, corrections + 1);
    }
    const letter = text[index];
    const isFirstNote = index === 0 && /[a-g]/.test(letter);
    explore(index + 1, guess + (isFirstNote ? letter.toUpperCase() : letter), corrections);
    for (const other of CONFUSIONS[letter] || []) {
      explore(index + 1, guess + other, corrections + 1);
    }
  };
  explore(0, "", 0);
  return guesses;
}
