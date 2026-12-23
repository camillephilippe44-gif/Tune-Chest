/** Chiffres de la tablature : reliés à leur note, et plus faciles à toucher. */
import { createShape, getClass, measure, readIndex } from "./svg.js";

const TAB_NUMBER = "abcjs-tabNumber";
const TOUCH_MARGIN = { x: 7, y: 3 };
const QUARTER_NOTE = 0.25;

const linkedDrawings = new WeakSet();

/**
 * Ajoute à chaque note de la portée la liste de ses chiffres (`_tb`), que la lecture et l'éditeur
 * de partitions colorent avec elle. Rend `[{ line, box, staffNote, duration }]`.
 */
export function linkTabNumbers(drawing) {
  if (linkedDrawings.has(drawing)) return [];
  linkedDrawings.add(drawing);
  const staffNotes = new Map();
  for (const note of drawing.querySelectorAll(".abcjs-note")) {
    if (!note.classList.contains(TAB_NUMBER)) staffNotes.set(getPlace(note), note);
  }
  return [...drawing.querySelectorAll(`.${TAB_NUMBER}`)].map((number) => {
    const staffNote = staffNotes.get(getPlace(number));
    if (staffNote) (staffNote._tb ??= []).push(number);
    const box = measure(number);
    if (box?.width) number.append(createTouchArea(box));
    return { line: readIndex(number, "l"), box, staffNote, duration: readDuration(number) };
  });
}

/** Ligne, mesure, note et voix : les mêmes sur la portée et sur la tablature. */
const getPlace = (element) =>
  ["l", "m", "n", "v"].map((letter) => readIndex(element, letter)).join(".");

/** « abcjs-d0-125 » → 0.125 (croche). */
function readDuration(element) {
  const match = /abcjs-d(\d+)-(\d+)/.exec(getClass(element));
  return match ? Number(`${match[1]}.${match[2]}`) : QUARTER_NOTE;
}

const createTouchArea = ({ x, y, width, height }) =>
  createShape("rect", {
    x: x - TOUCH_MARGIN.x,
    y: y - TOUCH_MARGIN.y,
    width: width + 2 * TOUCH_MARGIN.x,
    height: height + 2 * TOUCH_MARGIN.y,
    fill: "#000",
    "fill-opacity": 0,
    "stroke-opacity": 0,
  });
