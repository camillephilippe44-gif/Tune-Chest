/** Cherche toutes les positions d'un accord, de la plus courante à la plus rare. */
import { listDictionaryPositions } from "./dictionary.js";
import { readFrets, writeFrets } from "./frets.js";
import { INSTRUMENTS } from "./instruments.js";
import { wrapNote } from "./notes.js";
import { parseChord } from "./parse.js";
import { isExtraAllowed, scorePosition } from "./score.js";
import { USUAL_POSITIONS } from "./usual-positions.js";

const HIGHEST_FRET = { four: 10, six: 12 };
/** Une position du dictionnaire passe avant une position calculée de même valeur. */
const DICTIONARY_BONUS = 4;
const DICTIONARY_DEFAULT_SCORE = 2;
/** On montre au moins 14 positions, au plus 36, et entre les deux seulement les bonnes. */
const MIN_COUNT = 14;
const MAX_COUNT = 36;
const MAX_SCORE_GAP = 11;

/** Positions déjà calculées : la recherche prend du temps. */
const cache = new Map();

export function listPositions(name, instrument) {
  const key = `${instrument}|${name}`;
  if (!cache.has(key)) cache.set(key, computePositions(name, instrument));
  return cache.get(key);
}

function computePositions(name, instrument) {
  const chord = parseChord(name);
  if (!chord) return [];
  const search = describeSearch(chord, instrument);
  const ranked = [...searchNeck(search), ...rankDictionary(search)];
  ranked.sort((a, b) => a.score - b.score);
  const usual = readFrets(USUAL_POSITIONS[instrument]?.[name], search.openStrings.length);
  return keepBest(usual, ranked);
}

/** Tout ce qu'il faut savoir de l'accord et de l'instrument pour juger une position. */
function describeSearch(chord, instrument) {
  const { openStrings, maxStretch, minStrings } = INSTRUMENTS[instrument];
  const toNotes = (intervals) =>
    new Set(intervals.map((interval) => wrapNote(chord.root + interval)));
  return {
    ...chord,
    instrument,
    openStrings,
    maxStretch,
    minStrings,
    hasFourStrings: openStrings.length === 4,
    needed: toNotes(chord.intervals),
    optionalNotes: toNotes(chord.optional),
    third: chord.intervals.find((interval) => interval === 3 || interval === 4),
  };
}

/** Parcourt le manche, main posée à chaque case. */
function searchNeck(search) {
  const found = [];
  const highest = search.hasFourStrings ? HIGHEST_FRET.four : HIGHEST_FRET.six;
  for (let base = 0; base <= highest; base++) {
    const choices = search.openStrings.map((open) => listFretChoices(search, open, base));
    forEachCombination(choices, (frets) => {
      const score = scorePosition(frets, search, base);
      if (score !== null) found.push({ frets: [...frets], score });
    });
  }
  return found.sort((a, b) => a.score - b.score);
}

/** Cases possibles sur une corde, la main posée à la case `base` ; -1 : corde étouffée. */
function listFretChoices(search, open, base) {
  const choices = [-1];
  for (let fret = 0; fret <= base + search.maxStretch; fret++) {
    if (fret > 0 && fret < base) continue;
    const note = (open + fret) % 12;
    if (search.needed.has(note) || (fret === 0 && isExtraAllowed(search, note))) {
      choices.push(fret);
    }
  }
  return choices;
}

function forEachCombination(choices, visit, current = []) {
  const string = current.length;
  if (string === choices.length) {
    visit(current);
    return;
  }
  for (const choice of choices[string]) {
    current.push(choice);
    forEachCombination(choices, visit, current);
    current.pop();
  }
}

function rankDictionary(search) {
  return listDictionaryPositions(search)
    .filter((frets) => fitsName(frets, search))
    .map((frets) => {
      const score = scorePosition(frets, search) ?? DICTIONARY_DEFAULT_SCORE;
      return { frets, score: score - DICTIONARY_BONUS };
    });
}

/** Vérifie qu'une position du dictionnaire correspond bien au nom demandé. */
function fitsName(frets, { openStrings, needed, optionalNotes, root, bass, hasFourStrings }) {
  const sounding = frets
    .map((fret, string) => (fret < 0 ? null : openStrings[string] + fret))
    .filter((pitch) => pitch !== null);
  if (sounding.length < 2) return false;
  const notes = new Set(sounding.map((pitch) => pitch % 12));
  if (![...notes].every((note) => needed.has(note))) return false;
  if (![...needed].every((note) => notes.has(note) || optionalNotes.has(note))) return false;
  const lowest = Math.min(...sounding) % 12;
  if (bass !== root) return lowest === bass;
  const isFifthInBass = lowest === wrapNote(root + 7) && sounding.length <= 4;
  return hasFourStrings || lowest === root || isFifthInBass;
}

function keepBest(usual, ranked) {
  const kept = new Map();
  const keep = (frets) => {
    const text = writeFrets(frets);
    if (!kept.has(text)) kept.set(text, frets);
  };
  if (usual) keep(usual);
  const limit = ranked.length ? ranked[0].score + MAX_SCORE_GAP : 0;
  for (const { frets, score } of ranked) {
    if (kept.size >= MIN_COUNT && score > limit) break;
    keep(frets);
    if (kept.size >= MAX_COUNT) break;
  }
  return [...kept.values()];
}
