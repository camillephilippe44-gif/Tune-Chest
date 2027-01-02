/** Transpose une partition ABC : tonalité, notes, altérations et accords. Calcul pur. */
import { createChordChange } from "./change-chords.js";
import { LETTER_NOTES, toNote } from "./keys.js";

const LETTERS = "CDEFGAB";
const NATURALS = [...LETTERS].map((letter) => LETTER_NOTES[letter]);
/** Dièses (positifs) ou bémols (négatifs) à la clé de la gamme majeure de chaque lettre. */
const LETTER_FIFTHS = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, F: -1 };
const MODE_FIFTHS = {
  maj: 0,
  ion: 0,
  mix: -1,
  dor: -2,
  min: -3,
  aeo: -3,
  m: -3,
  phr: -4,
  lyd: 1,
  loc: -5,
};
const MOST_FIFTHS = 7;
const SHARP_ORDER = "FCGDAEB";
const FLAT_ORDER = "BEADGCF";
/** Écritures possibles de chaque note, comme tonique. */
const SPELLINGS = [
  ["C"],
  ["C#", "Db"],
  ["D"],
  ["D#", "Eb"],
  ["E"],
  ["F"],
  ["F#", "Gb"],
  ["G"],
  ["G#", "Ab"],
  ["A"],
  ["A#", "Bb"],
  ["B"],
];
const SHARPS = SPELLINGS.map(([name]) => name);
const FLATS = SPELLINGS.map((names) => names[names.length - 1]);
export const TONICS = SPELLINGS.flat().filter((name) => !["D#", "G#", "A#"].includes(name));

const KEY_LINE = /^K:\s*([A-G])([#b]?)(\s*)([A-Za-z]*)\s*(?:%.*)?$/i;
const TONIC = /^([A-G])([#b]?)$/;
const CHORD = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/;
const CHORD_TYPE = /^(?:m|maj|min|dim|aug|sus|add|M|\d|[()#b+\-°ø])*$/;
const NOTE = /^(\^\^|__|\^|_|=)?([A-Ga-g])([',]*)$/;
const WRITTEN_ALTERATIONS = { "^^": 2, "^": 1, "=": 0, _: -1, __: -2 };
const ALTERATION_SIGNS = { 2: "^^", 1: "^", 0: "=", [-1]: "_", [-2]: "__" };
const TOKENS = new RegExp(
  [
    /%.*/, // commentaire
    /"[^"]*(?:"|$)/, // accord ou indication
    /![^!\s|]*(?:!|$)|\+[^+]*\+/, // ornement
    /\[[A-Za-z]:[^\]]*(?:\]|$)/, // champ, comme [K:G]
    /(?:\^\^|__|\^|_|=)?[A-Ga-g][',]*/, // note
    /./, // barre, durée, espace…
  ]
    .map(({ source }) => source)
    .join("|"),
  "g",
);
const INFORMATION_LINE = /^[A-Za-z+]:/;

const readAlteration = (sign) => ({ "#": 1, b: -1 })[sign] || 0;
const getPitchClass = ({ letter, alteration }) =>
  toNote(NATURALS[LETTERS.indexOf(letter)] + alteration);

/** Altération de chaque lettre, de do à si. Les tonalités extrêmes ont des doubles altérations. */
function getSignature(fifths) {
  const order = fifths < 0 ? FLAT_ORDER : SHARP_ORDER;
  const count = Math.abs(fifths);
  return [...LETTERS].map((letter) => {
    const times = Math.floor((count + 6 - order.indexOf(letter)) / 7);
    return fifths < 0 ? -times : times;
  });
}

/** Lit « K:Edor ». Rend `null` si la tonalité n'est pas standard. */
function readKeyLine(line) {
  const match = KEY_LINE.exec(line.trim());
  if (!match) return null;
  const [, letterText, sign, space, modeText] = match;
  const mode = readMode(modeText);
  if (!(mode in MODE_FIFTHS)) return null;
  const letter = letterText.toUpperCase();
  const alteration = readAlteration(sign);
  const tonicFifths = LETTER_FIFTHS[letter] + 7 * alteration;
  return {
    letter,
    alteration,
    ending: modeText && space + modeText,
    modeFifths: MODE_FIFTHS[mode],
    fifths: tonicFifths + MODE_FIFTHS[mode],
  };
}
function readMode(text) {
  const mode = text.toLowerCase();
  if (!mode) return "maj";
  return mode === "m" ? mode : mode.slice(0, 3);
}

/** Intervalle vers `tonic`, le plus court : de -5 à 6 demi-tons. */
function measureInterval(key, tonic) {
  const match = TONIC.exec(tonic);
  if (!match) throw new Error("Tonalité cible inconnue.");
  const target = { letter: match[1], alteration: readAlteration(match[2]) };
  const semitones = toNote(getPitchClass(target) - getPitchClass(key));
  return semitones > 6 ? semitones - 12 : semitones;
}

/**
 * Tonalité d'arrivée : `{ name, letterShift, fifths }`. Entre deux écritures (C# ou Db), on prend
 * la moins altérée, sauf si `tonic` est donnée et que son armure existe. `letterShift` : nombre de
 * lettres dont chaque note se déplace.
 */
function findTargetKey(key, semitones, tonic, modeFifths = key.modeFifths) {
  const isWritable = tonic && Math.abs(countTonicFifths(tonic) + modeFifths) <= MOST_FIFTHS;
  const names = isWritable ? [tonic] : SPELLINGS[toNote(getPitchClass(key) + semitones)];
  const targets = names.map((name) => {
    const letter = name[0];
    const alteration = readAlteration(name[1]);
    return {
      name,
      letterShift: findLetterShift(key, { letter, alteration }, semitones),
      fifths: countTonicFifths(name) + modeFifths,
    };
  });
  return targets.reduce((best, target) =>
    Math.abs(target.fifths) < Math.abs(best.fifths) ? target : best,
  );
}
const countTonicFifths = (name) => LETTER_FIFTHS[name[0]] + 7 * readAlteration(name[1]);

function findLetterShift(key, target, semitones) {
  const start = LETTERS.indexOf(key.letter);
  const distance = LETTERS.indexOf(target.letter) - start;
  const wanted = NATURALS[start] + key.alteration + semitones - target.alteration;
  const octave = Math.round((wanted - NATURALS[start + distance]) / 12);
  return distance + 7 * octave;
}

/**
 * `target` : `{ tonic: "G" }`, ou `{ semi: 2 }` en demi-tons ; `mode` (« dor »), facultatif, change
 * aussi le mode : les notes de la gamme suivent, celles qui lui sont étrangères restent.
 * Rend `{ abc, s }`, `s` étant l'intervalle en demi-tons. Lance une erreur, à montrer, si c'est
 * impossible.
 * writtenKey : la tonalité du morceau (« Bb maj »), peut-être corrigée dans l'appli. L'intervalle
 * se compte à partir d'elle ; les notes se lisent toujours avec l'armure écrite dans l'ABC.
 */
export function transposeAbc(abc, target, writtenKey = "") {
  const lines = abc.replace(/\r/g, "").split("\n");
  const keyIndex = lines.findIndex((line) => line.startsWith("K:"));
  if (keyIndex < 0) throw new Error("Pas de tonalité (K:) dans l’ABC.");
  const key = readKeyLine(lines[keyIndex]);
  if (!key) throw new Error("Tonalité non standard : transposition impossible.");
  const start = readCorrectedKey(writtenKey, key);
  const { mode } = target;
  const tonic = target.tonic || (mode && !target.semi ? nameTonic(start) : undefined);
  const semitones = tonic ? measureInterval(start, tonic) : Number(target.semi) || 0;
  if (!semitones && !tonic) throw new Error("Choisis un intervalle différent de zéro.");

  const transposition = createTransposition(semitones, mode);
  lines[keyIndex] = transposition.changeKey(key, tonic, start);
  for (let index = keyIndex + 1; index < lines.length; index++) {
    lines[index] = transposition.transposeLine(lines[index]);
  }
  return { abc: lines.join("\n"), s: semitones };
}

const isSameKey = (a, b) => getPitchClass(a) === getPitchClass(b) && a.modeFifths === b.modeFifths;

/** Tonalité corrigée dans l'appli ; celle de l'ABC si c'est la même, ou si elle est inconnue. */
function readCorrectedKey(name, key) {
  const corrected = readKeyLine(`K:${name}`);
  if (!corrected) return key;
  if (isSameKey(corrected, key)) return key;
  return { ...corrected, ending: corrected.ending.trim().replace("maj", "") };
}

/** Récrit la partition avec l'armure de `name` (« Bb maj ») : les notes entendues restent. */
export function respellAbc(abc, name) {
  const lines = abc.replace(/\r/g, "").split("\n");
  const keyIndex = lines.findIndex((line) => line.startsWith("K:"));
  const key = keyIndex < 0 ? null : readKeyLine(lines[keyIndex]);
  const start = key && readCorrectedKey(name, key);
  if (start === key) return abc;
  const { changeKey, transposeLine } = createTransposition(0);
  lines[keyIndex] = changeKey(key, nameTonic(start), start);
  return lines.map((line, index) => (index > keyIndex ? transposeLine(line) : line)).join("\n");
}
const nameTonic = ({ letter, alteration }) => letter + ({ 1: "#", [-1]: "b" }[alteration] || "");

/** « E min » deux demi-tons plus haut : « F# min ». Une tonalité inconnue reste telle quelle. */
export function transposeKeyName(name, semitones) {
  const key = readKeyLine(`K:${name}`);
  return key ? findTargetKey(key, semitones).name + key.ending : name;
}

/** Dièses (positifs) ou bémols (négatifs) à la clé de « F#m » ; `null` si elle est inconnue. */
export const getKeySignature = (name) => readKeyLine(`K:${name}`)?.fifths ?? null;

/** Retient la tonalité en cours, et les altérations déjà écrites dans la mesure. */
function createTransposition(semitones, newMode) {
  let current;
  let main;
  let written;
  const startBar = () => {
    written = { source: new Map(), target: new Map() };
  };
  startBar();

  function changeKey(key, tonic, start = key) {
    main ||= start;
    // Une partie dans une autre tonalité garde son mode.
    const mode = isSameKey(start, main) ? newMode : undefined;
    const modeFifths = mode ? MODE_FIFTHS[mode] : start.modeFifths;
    const target = findTargetKey(start, semitones, tonic, modeFifths);
    const ending = mode ? mode.replace("maj", "") : start.ending;
    const name = target.name + ending;
    current = {
      scale: getSignature(start.fifths),
      changedScale: getSignature(start.fifths + modeFifths - start.modeFifths),
      changeChord: mode && createChordChange(nameTonic(start) + start.ending, name),
      letterShift: target.letterShift,
      hasFlats: target.fifths < 0,
      source: getSignature(key.fifths),
      target: getSignature(target.fifths),
    };
    return `K:${name}`;
  }
  function changeKeyInTune(text) {
    const key = readKeyLine(text);
    if (!key) {
      throw new Error("Changement de tonalité non standard : transposition impossible.");
    }
    return changeKey(key, semitones ? undefined : nameTonic(key));
  }

  function transposeLine(line) {
    if (line.startsWith("K:")) return changeKeyInTune(line);
    if (INFORMATION_LINE.test(line) || line.trim().startsWith("%")) return line;
    return line.replace(TOKENS, transposeToken);
  }
  function transposeToken(token) {
    if (token === "|") startBar();
    if (/^".*"$/.test(token)) return `"${transposeChord(token.slice(1, -1))}"`;
    if (token.startsWith("[K:")) return `[${changeKeyInTune(token.slice(1).replace("]", ""))}]`;
    return NOTE.test(token) ? transposeNote(token) : token;
  }

  function transposeChord(chord) {
    const match = CHORD.exec(chord);
    if (!match || !CHORD_TYPE.test(match[3])) return chord;
    if (current.changeChord) return current.changeChord(chord);
    if (!semitones) return chord;
    const [, letter, sign, type, bassLetter, bassSign] = match;
    const names = current.hasFlats ? FLATS : SHARPS;
    const move = (from, fromSign) =>
      names[toNote(LETTER_NOTES[from] + readAlteration(fromSign) + semitones)];
    return move(letter, sign) + type + (bassLetter ? `/${move(bassLetter, bassSign)}` : "");
  }

  function transposeNote(text) {
    const [, sign, letterText, octaveSigns] = NOTE.exec(text);
    const letter = LETTERS.indexOf(letterText.toUpperCase());
    const octave = readOctave(letterText, octaveSigns);
    const position = letter + 7 * octave;
    if (sign) written.source.set(position, WRITTEN_ALTERATIONS[sign]);
    const alteration = written.source.get(position) ?? current.source[letter];
    const { scale, changedScale } = current;
    const changed = alteration === scale[letter] ? changedScale[letter] : alteration;
    const pitch = 12 * octave + NATURALS[letter] + changed + semitones;
    return writeNote(position + current.letterShift, pitch);
  }
  function writeNote(position, pitch) {
    const octave = Math.floor(position / 7);
    const letter = position - 7 * octave;
    const alteration = pitch - 12 * octave - NATURALS[letter];
    if (Math.abs(alteration) > 2) {
      throw new Error("Altération trop complexe : transposition impossible.");
    }
    const usual = written.target.get(position) ?? current.target[letter];
    if (alteration === usual) return writeOctave(LETTERS[letter], octave);
    written.target.set(position, alteration);
    return ALTERATION_SIGNS[alteration] + writeOctave(LETTERS[letter], octave);
  }
  return { changeKey, transposeLine };
}

const countSigns = (text, sign) => text.split(sign).length - 1;
/** Octave 0 : lettres majuscules ; 1 : minuscules. */
const readOctave = (letter, signs) =>
  (letter === letter.toLowerCase() ? 1 : 0) + countSigns(signs, "'") - countSigns(signs, ",");
const writeOctave = (letter, octave) =>
  octave > 0 ? letter.toLowerCase() + "'".repeat(octave - 1) : letter + ",".repeat(-octave);
