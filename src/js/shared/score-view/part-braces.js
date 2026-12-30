/** Accolades A, A′, B… dessinées sur une partition d'abcjs : éditeur et carte d'un morceau. */
import { UNNAMED } from "../abc/parts.js";
import { setCssVariables } from "../dom.js";
import { last } from "../lists.js";
import { measureText } from "../part-pill/text-width.js";

const SVG = "http://www.w3.org/2000/svg";
/** Étiquette de la lettre, en points de l'écran ; petite sur la carte d'un morceau. */
const TAB = { width: 24, height: 22, textSize: 14 };
const SMALL_TAB = { width: 18, height: 18, textSize: 12 };
/** Le nom rétrécit pour tenir dans son étiquette. */
const TAB_PADDING = 4;
const SMALLEST_TEXT = 7;
const HOOK = 5;
/** Sur une petite portée, l'accolade dépasse quand même de sa lettre. */
const MIN_BRANCH = 5;
const TOUCH_WIDTH = 40;
const LAYER = "part-labels";
const TABLATURE_ONLY = ".is-tablature-only";
const TAB_NUMBER = ".abcjs-tabNumber";

export const showPartName = (name) => name.replace(/'/g, "′");
/** « Accolade A′ », ou « Accolade sans lettre ». */
export const describeBrace = (name) =>
  name === UNNAMED ? "Accolade sans lettre" : `Accolade ${showPartName(name)}`;

/**
 * `score` : `{ parts, measures }`, accolades et mesures de `readBraces`.
 * `notes` : `[{ start, textStart, shapes }]`.
 * `isLine` : accolades au-dessus de la musique. `margin` : place à gauche, hors du dessin.
 * `isSmall` : carte d'un morceau ; une partie qui commence au milieu d'une ligne y a sa lettre.
 * Rend `[{ part, label }]`.
 */
export function drawPartBraces(svg, { parts, measures }, notes, options = {}) {
  const { isLine = false, isSmall = false, margin = 0 } = options;
  svg.querySelector(`:scope > .${LAYER}`)?.remove();
  const layer = createLayer(svg);
  svg.append(layer);
  const staves = listStaves(svg);
  const { left, top } = svg.getBoundingClientRect();
  const place = { left: left - margin, top, tab: isSmall ? SMALL_TAB : TAB };
  const labels = [];
  let previousArea = null;
  for (const part of parts) {
    const start = measures[part.first].contentStart;
    const end = measures[part.last].end;
    const partNotes = notes.filter((note) => note.textStart >= start && note.start < end);
    const areas = readAreas(partNotes, staves);
    if (!areas.length) continue;
    const isInside = isSmall && areas[0].staff === previousArea?.staff;
    previousArea = last(areas);
    if (isInside) layer.append(drawInside(part, areas.shift(), place));
    if (!areas.length) continue;
    const label = (isLine ? drawAbove : drawBeside)(part, areas, place);
    layer.append(label);
    labels.push({ part, label });
  }
  return labels;
}

/**
 * Portées de la première voix : `{ middle, shown }`, sa hauteur et ce qui se voit à l'écran — avec
 * la tablature du dessous, ou elle seule quand la portée est cachée.
 */
function listStaves(svg) {
  const all = [...svg.querySelectorAll(".abcjs-staff")];
  const isTablature = (staff) => staff.classList.contains("abcjs-v1");
  const tablatures = svg.querySelector(TAB_NUMBER) ? all.filter(isTablature) : [];
  const isStaffHidden = Boolean(svg.closest(TABLATURE_ONLY));
  return all
    .filter((staff) => !isTablature(staff))
    .map((staff, index) => {
      const place = staff.getBoundingClientRect();
      const tablature = tablatures[index]?.getBoundingClientRect() || place;
      const { top } = isStaffHidden ? tablature : place;
      const shown = { top, bottom: tablature.bottom };
      return { middle: (place.top + place.bottom) / 2, shown };
    });
}

/** Portées qui contiennent les notes, avec la largeur que ces notes occupent. */
function readAreas(notes, staves) {
  const places = notes
    .map(({ shapes }) => shapes[0]?.getBoundingClientRect())
    .filter((place) => place?.height);
  const areas = new Map();
  for (const { left, right, top, bottom } of places) {
    const middle = (top + bottom) / 2;
    const getDistance = (staff) => Math.abs(staff.middle - middle);
    const staff = staves.reduce((best, other) =>
      getDistance(other) < getDistance(best) ? other : best,
    );
    const { shown } = staff;
    const area = areas.get(staff) || { staff, top: shown.top, bottom: shown.bottom, left, right };
    area.left = Math.min(area.left, left);
    area.right = Math.max(area.right, right);
    areas.set(staff, area);
  }
  return [...areas.values()];
}

/** Page : accolade à gauche des lignes de la partie. */
function drawBeside({ name }, areas, { left, tab }) {
  const tops = areas.map((area) => area.top);
  const bottoms = areas.map((area) => area.bottom);
  const middle = (Math.min(...tops) + Math.max(...bottoms)) / 2;
  const minHalf = tab.height / 2 + MIN_BRANCH;
  const top = Math.min(...tops, middle - minHalf);
  const bottom = Math.max(...bottoms, middle + minHalf);
  const x = left + tab.width / 2 + 1;
  const y = (top + bottom) / 2;
  const half = tab.height / 2;
  return createLabel(name, {
    x,
    y,
    path:
      name === UNNAMED
        ? `M${x + HOOK} ${top}H${x}V${bottom}H${x + HOOK}`
        : `M${x + HOOK} ${top}H${x}V${y - half}M${x} ${y + half}V${bottom}H${x + HOOK}`,
    tab,
    touchArea: { x: left, y: top, width: tab.width + 4, height: bottom - top },
  });
}

/** Partie qui commence au milieu d'une ligne : sa lettre, posée sur la barre d'avant. */
function drawInside({ name }, { left, top }, { tab }) {
  const x = left - tab.width / 2;
  const y = top - tab.height / 2;
  return createLabel(name, {
    x,
    y,
    tab,
    path: name === UNNAMED ? `M${x + HOOK} ${y}H${x}V${top + HOOK}` : `M${x} ${y}V${top + HOOK}`,
    touchArea: {
      x: x - tab.width / 2,
      y: y - tab.height / 2,
      width: tab.width,
      height: tab.height,
    },
  });
}

/** Une seule ligne : accolade au-dessus des notes de la partie. */
function drawAbove({ name }, areas, { top, tab }) {
  const [{ left, right }] = areas;
  const x = left + tab.width / 2;
  const y = top + tab.height / 2 + 2;
  return createLabel(name, {
    x,
    y,
    tab,
    path:
      name === UNNAMED
        ? `M${left} ${y + HOOK}V${y}H${right}V${y + HOOK}`
        : `M${x + tab.width / 2} ${y}H${right}V${y + HOOK}`,
    touchArea: { x: left, y: y - tab.height / 2, width: TOUCH_WIDTH, height: tab.height + 6 },
  });
}

/** Le calque se mesure en points de l'écran, quelle que soit la taille du dessin. */
function createLayer(svg) {
  const { a, b, c, d, e, f } = svg.getScreenCTM().inverse();
  return createShape("g", {
    class: LAYER,
    transform: `matrix(${[a, b, c, d, e, f].join(" ")})`,
  });
}
function createShape(name, attributes) {
  const shape = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
  return shape;
}

function createLabel(name, { x, y, tab, path, touchArea }) {
  const label = createShape("g", { class: "part-label-mark" });
  const touched = createShape("rect", { ...touchArea, class: "touch-area" });
  if (name === UNNAMED) {
    label.append(createShape("path", { d: path }), touched);
    return label;
  }
  const text = createShape("text", { x, y });
  text.textContent = showPartName(name);
  const fitted = (tab.width - TAB_PADDING) / measureText(text.textContent);
  setCssVariables(text, {
    "--name-size": `${Math.max(SMALLEST_TEXT, Math.min(tab.textSize, fitted)).toFixed(1)}px`,
  });
  label.append(
    createShape("path", { d: path }),
    createShape("rect", {
      x: x - tab.width / 2,
      y: y - tab.height / 2,
      width: tab.width,
      height: tab.height,
      rx: 6,
    }),
    text,
    touched,
  );
  return label;
}
