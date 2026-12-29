/**
 * Plusieurs mesures choisies dans une grille libre, même dans plusieurs blocs.
 * `state.span` : `{ anchor, end }`, deux mesures `{ elementId, barIndex }`, ou `null`.
 */
import { confirmAction, notify } from "../../bridges/common.js";
import { getCopiedBars, setCopiedBars } from "../../bridges/sheet.js";
import { copyData, last } from "../../shared/lists.js";
import { placeCopies } from "../../shared/music/bar-copies.js";
import { pasteBars } from "./bar-actions.js";
import { isBars, listBars, MAX_BARS, setOffset } from "./elements.js";

const isSame = (one, other) => one.elementId === other.elementId && one.barIndex === other.barIndex;
const writePlural = (count) => (count > 1 ? "s" : "");

/** Mesures choisies, dans l'ordre de la feuille. */
export function listSpan(elements, span) {
  if (!span) return [];
  const bars = listBars(elements);
  const ends = [span.anchor, span.end].map((place) => bars.findIndex((bar) => isSame(bar, place)));
  return ends.includes(-1) ? [] : bars.slice(Math.min(...ends), Math.max(...ends) + 1);
}

/** Choisit de `anchor` à `end`, sans redessiner. */
export function setSpan({ state, getElements }, anchor, end) {
  const span = { anchor, end };
  const [first] = listSpan(getElements(), span);
  if (!first) return;
  const selection = { ...first, part: 0 };
  Object.assign(state, { span, selection, lastPart: null, written: null, choice: "" });
}

const getPlaces = ({ state, getElements }) => listSpan(getElements(), state.span);
const getBarsAt = (editor, places) =>
  copyData(places.map(({ elementId, barIndex }) => editor.findElement(elementId).m[barIndex]));

function empty(editor, places) {
  for (const place of places) editor.setBarAt(place, []);
}

/** Fin de la sélection : la première mesure reste choisie, prête à recevoir « Coller ». */
function leave({ state }) {
  Object.assign(state, { span: null, areBarToolsOpen: true });
}

export function copySpan(editor) {
  const places = getPlaces(editor);
  setCopiedBars(getBarsAt(editor, places));
  leave(editor);
  editor.redraw();
  const plural = writePlural(places.length);
  const copied = `${places.length} mesure${plural} copiée${plural}`;
  notify(`${copied}. Touche la mesure de destination puis « Coller ».`);
}

/** Les mesures restent, vides : la feuille garde sa forme. */
export function cutSpan(editor) {
  const places = getPlaces(editor);
  setCopiedBars(getBarsAt(editor, places));
  empty(editor, places);
  leave(editor);
  editor.update();
  const plural = writePlural(places.length);
  const cut = `${places.length} mesure${plural} coupée${plural}`;
  notify(`${cut}. Touche la mesure de destination puis « Coller ».`);
}

export function pasteOnSpan(editor) {
  if (!getCopiedBars().length) return;
  leave(editor);
  pasteBars(editor);
}

export function clearSpan(editor) {
  empty(editor, getPlaces(editor));
  editor.update();
}

/** La copie va juste après, et devient la sélection : on peut dupliquer encore. */
export function duplicateSpan(editor) {
  const places = getPlaces(editor);
  const { elementId, barIndex } = last(places);
  const element = editor.findElement(elementId);
  const bars = [...element.m];
  const start = barIndex + 1;
  placeCopies(bars, start, getBarsAt(editor, places));
  if (bars.length > MAX_BARS) {
    notify(`Un bloc a ${MAX_BARS} mesures au plus.`);
    return;
  }
  element.m = bars;
  setOffset(element, element.of || 0);
  const end = { elementId, barIndex: start + places.length - 1 };
  setSpan(editor, { elementId, barIndex: start }, end);
  editor.update();
}

/** Enlève les mesures ; un bloc qui n'en a plus disparaît. */
export async function removeSpan(editor) {
  const places = getPlaces(editor);
  const question = `Enlever ${places.length} mesures de la grille ?`;
  if (places.length > 1 && !(await confirmAction(question))) return;
  const sheet = editor.getSheet();
  for (const element of sheet.e.filter(isBars)) {
    element.m = element.m.filter(
      (_, barIndex) => !places.some((place) => isSame(place, { elementId: element.id, barIndex })),
    );
    setOffset(element, element.of || 0);
  }
  sheet.e = sheet.e.filter((element) => !isBars(element) || element.m.length);
  Object.assign(editor.state, { span: null, selection: null });
  editor.update();
}
