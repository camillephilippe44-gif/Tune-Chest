/** Accord d'un mot : le trouver, le décaler. Aucun accès à l'écran. */
import { storeChordsInText } from "../lyrics-model.js";
import { getPartTitle } from "../song-text.js";

const WORD = /((?:\[[^[\]]+\])*)([^\s[]*)/g;

/**
 * Mot à cette position : `{ start, wordStart, chord, word }`. Son accord va de `start` à
 * `wordStart`. `null` dans un titre de partie ou une ligne vide.
 */
export function findWord(text, position) {
  const lineStart = text.lastIndexOf("\n", position - 1) + 1;
  const line = text.slice(lineStart, `${text}\n`.indexOf("\n", position));
  if (getPartTitle(line) || !line.trim()) return null;
  let found = null;
  for (const match of line.matchAll(WORD)) {
    if (!match[0]) continue;
    found = match;
    if (position - lineStart <= match.index + match[0].length) break;
  }
  if (!found) return null;
  const [, chords, word] = found;
  const lastChord = /\[([^[\]]+)\]$/.exec(chords);
  const chordsStart = lineStart + found.index;
  return {
    start: chordsStart + (lastChord ? lastChord.index : chords.length),
    wordStart: chordsStart + chords.length,
    chord: lastChord ? lastChord[1] : "",
    word,
  };
}

/**
 * Décale l'accord d'une lettre dans sa ligne ; la mise en forme suit chaque lettre.
 * Rend `{ model, start, wordStart }`, ou `null` s'il est déjà au bout de la ligne.
 */
export function moveChord({ text, formats, alignments }, { start, wordStart }, step) {
  const others = [];
  for (let i = 0; i < text.length; i++) if (i < start || i >= wordStart) others.push(i);
  const letter = (index) => text[others[index]];
  const position = findNextPlace(letter, others.length, start, step);
  if (position === null) return null;
  const chordLetters = Array.from({ length: wordStart - start }, (_, index) => start + index);
  const order = [...others.slice(0, position), ...chordLetters, ...others.slice(position)];
  return {
    model: storeChordsInText({
      text: order.map((index) => text[index]).join(""),
      formats: order.map((index) => formats[index]),
      alignments,
    }),
    start: position,
    wordStart: position + chordLetters.length,
  };
}

/** Une lettre plus loin, en sautant les autres accords entiers. */
function findNextPlace(letter, length, position, step) {
  let place = position;
  if (step > 0) {
    if (place >= length || letter(place) === "\n") return null;
    if (letter(place) === "[") while (place < length && letter(place) !== "]") place++;
    return place + 1;
  }
  if (place <= 0 || letter(place - 1) === "\n") return null;
  place--;
  if (letter(place) === "]") while (place > 0 && letter(place) !== "[") place--;
  return place;
}
