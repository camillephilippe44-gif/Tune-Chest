/**
 * Tablature seule : la portée est cachée (tablature.css), la tablature prend sa place, les lignes se
 * resserrent, et le rythme est dessiné sous les chiffres. abcjs ne sait pas le faire lui-même.
 */
import { updateCssVariables } from "../../../shared/dom.js";
import { createRhythm, RHYTHM_HEIGHT } from "./rhythm.js";
import { createShape, measure, readIndex } from "./svg.js";
import { linkTabNumbers } from "./tab-numbers.js";

const ABOVE_STAFF = ".abcjs-chord, .abcjs-decoration, .abcjs-annotation";
/** Reste visible quand la portée est cachée. */
const EXTRA = "tablature-extra";
const LINE_SPACING = 12;
const RHYTHM_MARGIN = 4;
const BOTTOM_MARGIN = 6;

const doneDrawings = new WeakSet();

/** Rend `false` si le dessin n'est pas encore affiché, donc impossible à mesurer. */
export function hideStaves(drawing) {
  if (doneDrawings.has(drawing)) return true;
  const tablatures = [...drawing.querySelectorAll(".abcjs-staff.abcjs-v1")];
  if (!tablatures.length) return true;
  if (!measure(tablatures[0])?.height) return false;
  doneDrawings.add(drawing);
  drawing.classList.add("is-tablature-only");

  const definitions = getDefinitions(drawing);
  const numbers = linkTabNumbers(drawing);
  let previous = null;
  for (const element of tablatures) {
    const line = readLine(drawing, element, numbers);
    if (!line) continue;
    keepTablatureBars(line, definitions);
    previous = moveUp(drawing, line, previous);
  }
  if (previous) setHeight(drawing, previous.bottom + BOTTOM_MARGIN);
  return true;
}

function getDefinitions(drawing) {
  const existing = drawing.querySelector("defs");
  if (existing) return existing;
  const definitions = createShape("defs");
  drawing.prepend(definitions);
  return definitions;
}

/** Une ligne de musique : cadres de la portée et de la tablature, et tout ce qui en fait partie. */
function readLine(drawing, element, numbers) {
  const index = readIndex(element, "l");
  if (index === null) return null;
  const lineClass = `abcjs-l${index}`;
  const staffElement = drawing.querySelector(`.abcjs-staff.abcjs-v0.${lineClass}`);
  const staff = staffElement && measure(staffElement);
  const tablature = measure(element);
  if (!staff || !tablature) return null;
  const parts = [...drawing.querySelectorAll(`.${lineClass}`)].filter(
    (part) => !part.parentElement.closest(`.${lineClass}`),
  );
  const lineNumbers = numbers.filter(({ line }) => line === index);
  return { staff, tablature, lineClass, parts, numbers: lineNumbers };
}

/** Une barre de mesure traverse portée et tablature : seul le bas reste visible. */
function keepTablatureBars({ tablature, parts }, definitions) {
  const id = `tablature-${Math.random().toString(36).slice(2, 8)}`;
  const clip = createShape("clipPath", { id });
  const area = { x: -9999, y: tablature.y - 0.5, width: 99999, height: tablature.height + 1 };
  clip.append(createShape("rect", area));
  definitions.append(clip);
  parts.forEach((part, index) => {
    if (!/abcjs-bar/.test(part.getAttribute("class"))) return;
    const box = measure(part);
    const isAcross = box && box.y < tablature.y - 4 && box.y + box.height > tablature.y + 4;
    if (!isAcross) return;
    const wrapper = createShape("g", { class: EXTRA });
    part.before(wrapper);
    wrapper.append(part);
    part.classList.add(EXTRA);
    part.setAttribute("clip-path", `url(#${id})`);
    parts[index] = wrapper;
  });
}

/**
 * Remonte une ligne. Ce qui est au-dessus de la portée (accords, reprises, parties) reste
 * au-dessus de la tablature. `previous` : `{ shift, bottom }` de la ligne précédente.
 */
function moveUp(drawing, line, previous) {
  const { staff, tablature, parts } = line;
  const isAbove = (box) => Boolean(box?.height) && box.y + box.height <= staff.y + 1;
  const above = [];
  const inside = [];
  for (const part of parts) {
    const isOver = !part.classList.contains(EXTRA) && isAbove(measure(part));
    (isOver ? above : inside).push(part);
  }
  const signs = inside
    .flatMap((part) => [...part.querySelectorAll(ABOVE_STAFF)])
    .filter((sign) => isAbove(measure(sign)));
  const top = Math.min(...[...above, ...signs].map((element) => measure(element).y));

  const staffHeight = tablature.y - staff.y;
  let shiftAbove = previous ? previous.shift : 0;
  if (previous) {
    const start = Math.min(top - shiftAbove, tablature.y - shiftAbove - staffHeight);
    shiftAbove += start - (previous.bottom + LINE_SPACING);
  }
  const shift = shiftAbove + staffHeight;

  const rhythm = createRhythm(drawing, line.numbers, line);
  drawing.append(rhythm);
  for (const part of above) translate(part, -shiftAbove);
  for (const part of [...inside, rhythm]) translate(part, -shift);
  for (const sign of signs) {
    sign.classList.add(EXTRA);
    sign.setAttribute("transform", `translate(0,${shift - shiftAbove})`);
  }
  const end = tablature.y + tablature.height + RHYTHM_HEIGHT + RHYTHM_MARGIN - shift;
  return { shift, bottom: Math.max(previous?.bottom ?? 0, end) };
}

function translate(element, distance) {
  const own = element.getAttribute("transform");
  element.setAttribute("transform", `translate(0,${distance})${own ? ` ${own}` : ""}`);
}

/** Raccourcit le dessin, sans changer sa largeur. `bottom` : dernier point à montrer. */
function setHeight(drawing, bottom) {
  const view = drawing.viewBox?.baseVal;
  const written = drawing.getAttribute("height");
  if (!view?.height) {
    if (Number(written)) drawing.setAttribute("height", bottom);
    return;
  }
  const height = bottom - view.y;
  const ratio = height / view.height;
  if (written && !written.includes("%")) {
    drawing.setAttribute("height", Number.parseFloat(written) * ratio);
  }
  drawing.setAttribute("viewBox", [view.x, view.y, view.width, height].join(" "));
  // Dessin adapté à la largeur : abcjs réserve sa hauteur en pourcentage dans l'élément autour.
  const holder = drawing.parentElement;
  if (/padding-bottom:\s*[\d.]+%/.test(holder?.getAttribute("style")) && view.width) {
    updateCssVariables(holder, { "padding-bottom": `${(height / view.width) * 100}%` });
  }
}
