/**
 * Écrire les accords l'un après l'autre : chacun va dans la place choisie de la mesure, et une mesure
 * remplie laisse la main à la suivante. Aucun accès à l'écran.
 *
 * Dans la grille, une mesure ne garde que ses accords : tant qu'elle n'est pas remplie, ses places
 * vides sont dans `drafts`. `place` : l'accord à remplir dans la mesure choisie. `written` : le dernier
 * accord écrit, quand on est déjà à la mesure d'après.
 */
import {
  eraseChord,
  findFirstEmptyPart,
  findNextPart,
  getBeatIndex,
  getPartAt,
  isChord,
  listParts,
  setChord,
  splitBar,
} from "../../../shared/music/bar-places.js";
import { listSelected, selectBar } from "./selection.js";

const isBlank = (bar) => listParts(bar).every(({ chord }) => !chord);
const countParts = (beats) => new Set(beats.filter(Number.isInteger)).size;

export function createBarWriting({ grid, selection }) {
  /** Numéro de mesure → `{ bar, text }` ; oublié si la grille a changé autrement. */
  const drafts = new Map();
  let draftBarCount = 0;
  let place = null;
  let written = null;

  const toText = (index) => JSON.stringify(grid.m[index] || []);
  const isWrittenBefore = () =>
    written?.index === selection.current - 1 && written.text === toText(written.index);

  return {
    getBarAt,
    getPlaces,
    choosePart,
    chooseSplit,
    drawBar,
    write,
    getLastChord,
    changeLast,
    erase,
    reset,
  };

  /** Mesure avec ses places vides. */
  function getBarAt(index) {
    const draft = drafts.get(index);
    const isKept = draft?.text === toText(index) && draftBarCount === grid.m.length;
    return isKept ? draft.bar : grid.m[index] || [];
  }

  /** Mesure choisie, et la place à remplir : `{ index, bar, part, lastPart }`. */
  function getPlaces() {
    const index = selection.current;
    const bar = getBarAt(index);
    const isKept = place?.index === index && place.text === JSON.stringify(bar);
    const { part, lastPart } = isKept ? place : { part: 0, lastPart: null };
    return { index, bar, part, lastPart, isKept };
  }

  function keepBar(index, bar) {
    if (draftBarCount !== grid.m.length) drafts.clear();
    draftBarCount = grid.m.length;
    const chords = listParts(bar).map(({ chord }) => chord);
    const hasRoom = chords.some((chord) => !chord);
    grid.m[index] = hasRoom ? chords.filter(Boolean) : bar;
    drafts.set(index, { bar, text: toText(index) });
  }

  function keepPlace(bar, part, lastPart) {
    const index = selection.current;
    keepBar(index, bar);
    place = { index, part, lastPart, text: JSON.stringify(bar) };
  }

  function choosePart(part) {
    written = null;
    keepPlace(getPlaces().bar, part, null);
  }

  /** Plusieurs mesures choisies : toutes sont découpées, et l'on écrit dans la première. */
  function chooseSplit(beats) {
    const bars = listSelected(selection);
    if (bars.length > 1) {
      for (const index of bars) splitWithoutLoss(index, beats);
      selectBar(selection, bars[0]);
      reset();
      return;
    }
    const { bar, part, lastPart } = splitBar(getPlaces().bar, beats);
    keepPlace(bar, part, lastPart);
  }

  /** Mesure découpée à la main : on la choisit, et l'on écrit dans sa première place vide. */
  function drawBar(index, bar) {
    selectBar(selection, index);
    reset();
    keepPlace(bar, findFirstEmptyPart(bar), null);
  }

  /** Une mesure dont les accords ne rempliraient pas exactement ce découpage reste telle quelle. */
  function splitWithoutLoss(index, beats) {
    const bar = getBarAt(index);
    const chordCount = listParts(bar).filter(({ chord }) => isChord(chord)).length;
    if (isBlank(bar) || chordCount === countParts(beats)) keepBar(index, splitBar(bar, beats).bar);
  }

  /** Rend `true` si la mesure est remplie et que la suivante est choisie. */
  function write(chord) {
    const { bar, part } = getPlaces();
    selectBar(selection, selection.current);
    const beat = getBeatIndex(bar, part);
    const filled = setChord(bar, part, chord);
    const lastPart = getPartAt(filled, beat);
    const nextPart = findNextPart(filled, beat);
    keepPlace(filled, nextPart < 0 ? lastPart : nextPart, lastPart);
    written = null;
    const { current } = selection;
    if (nextPart >= 0 || current >= grid.m.length - 1) return false;
    selectBar(selection, current + 1);
    place = null;
    written = { index: current, text: toText(current), part: lastPart };
    return true;
  }

  /** Dernier accord écrit, sinon celui de la place choisie, sinon le dernier de la mesure. */
  function findLast() {
    const { bar, part, lastPart, isKept } = getPlaces();
    const parts = listParts(bar);
    const chosen = lastPart ?? (isKept ? part : null);
    if (chosen !== null && parts[chosen]?.chord) return { bar, part: chosen };
    if (isWrittenBefore()) return { ...written, bar: getBarAt(written.index), isBefore: true };
    const last = parts.map(({ chord }) => isChord(chord)).lastIndexOf(true);
    return last < 0 ? null : { bar, part: last };
  }

  /** Accord que `changeLast` changerait, ou `null`. */
  function getLastChord() {
    const last = findLast();
    const chord = last && listParts(last.bar)[last.part].chord;
    return isChord(chord) ? chord : null;
  }

  /** Change le dernier accord, même si l'on est passé à la mesure suivante. Rend l'accord changé. */
  function changeLast(change) {
    const last = findLast();
    const chord = getLastChord();
    if (!chord) return null;
    const changed = change(chord);
    const bar = setChord(last.bar, last.part, changed);
    if (last.isBefore) {
      keepBar(last.index, bar);
      written.text = toText(last.index);
    } else keepPlace(bar, getPlaces().part, last.part);
    return changed;
  }

  /** Efface le dernier accord et revient à sa place ; une mesure vide perd d'abord son découpage. */
  function erase() {
    const last = findLast();
    if (!last) {
      keepPlace([], 0, null);
      return;
    }
    if (last.isBefore) selectBar(selection, last.index);
    written = null;
    const { bar, part } = eraseChord(last.bar, last.part, null);
    keepPlace(bar, part, null);
  }

  /** On a choisi une autre mesure : seules les mesures encore vides gardent leur découpage. */
  function reset() {
    place = null;
    written = null;
    for (const [index, { bar }] of drafts) if (!isBlank(bar)) drafts.delete(index);
  }
}
