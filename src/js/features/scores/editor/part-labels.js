/** Accolades A, A′, B… dessinées sur la partition ; toucher une lettre permet de la changer. */
import { openActionSheet } from "../../../bridges/songs.js";
import { readParts } from "../../../shared/abc/parts.js";
import { deletePart, renamePart, resetParts, showPartName } from "./operations/parts.js";

const SVG = "http://www.w3.org/2000/svg";
const NAMES = ["A", "A'", "B", "B'", "C", "C'", "D", "D'"];
/** Mesures de l'accolade, en points de l'écran. */
const TAB = { width: 24, height: 22 };
const HOOK = 5;
const TOUCH_WIDTH = 40;

/** `apply` reçoit l'opération choisie dans le menu. */
export function drawPartLabels(paper, { abc, notes }, { isLine, apply }) {
  const svg = paper.querySelector("svg");
  if (!svg || !notes.length || /^V:/m.test(abc)) return;
  const { parts, measures, isWritten } = readParts(abc);
  const layer = createLayer(svg);
  svg.append(layer);
  const staves = listStaves(svg);
  for (const part of parts) {
    const start = measures[part.first].contentStart;
    const end = measures[part.last].end;
    const partNotes = notes.filter((note) => note.textStart >= start && note.start < end);
    const areas = readAreas(partNotes, staves);
    if (!areas.length) continue;
    const draw = isLine ? drawAbove : drawBeside;
    const label = draw(part, areas, svg.getBoundingClientRect());
    label.addEventListener("click", (event) => {
      event.stopPropagation();
      openPartMenu({ part, isWritten, apply });
    });
    layer.append(label);
  }
}

/** Portées de la première voix, avec leur place à l'écran. */
const listStaves = (svg) =>
  [...svg.querySelectorAll(".abcjs-staff")]
    .filter((staff) => !staff.classList.contains("abcjs-v1"))
    .map((staff) => staff.getBoundingClientRect());

/** Portées qui contiennent les notes, avec la largeur que ces notes occupent. */
function readAreas(notes, staves) {
  const places = notes
    .map(({ shapes }) => shapes[0]?.getBoundingClientRect())
    .filter((place) => place?.height);
  const areas = new Map();
  for (const { left, right, top, bottom } of places) {
    const middle = (top + bottom) / 2;
    const getDistance = (staff) => Math.abs((staff.top + staff.bottom) / 2 - middle);
    const staff = staves.reduce((best, other) =>
      getDistance(other) < getDistance(best) ? other : best,
    );
    const area = areas.get(staff) || { top: staff.top, bottom: staff.bottom, left, right };
    area.left = Math.min(area.left, left);
    area.right = Math.max(area.right, right);
    areas.set(staff, area);
  }
  return [...areas.values()];
}

/** Page : accolade à gauche des lignes de la partie. */
function drawBeside({ name }, areas, origin) {
  const top = Math.min(...areas.map((area) => area.top));
  const bottom = Math.max(...areas.map((area) => area.bottom));
  const x = origin.left + TAB.width / 2 + 1;
  const y = (top + bottom) / 2;
  const half = TAB.height / 2;
  return createLabel(name, {
    x,
    y,
    path: `M${x + HOOK} ${top}H${x}V${y - half}` + `M${x} ${y + half}V${bottom}H${x + HOOK}`,
    touchArea: { x: origin.left, y: top, width: TAB.width + 4, height: bottom - top },
  });
}

/** Une seule ligne : accolade au-dessus des notes de la partie. */
function drawAbove({ name }, areas, origin) {
  const [{ left, right }] = areas;
  const x = left + TAB.width / 2;
  const y = origin.top + TAB.height / 2 + 2;
  return createLabel(name, {
    x,
    y,
    path: `M${x + TAB.width / 2} ${y}H${right}V${y + HOOK}`,
    touchArea: { x: left, y: y - TAB.height / 2, width: TOUCH_WIDTH, height: TAB.height + 6 },
  });
}

/** Le calque se mesure en points de l'écran, quelle que soit la taille du dessin. */
function createLayer(svg) {
  const { a, b, c, d, e, f } = svg.getScreenCTM().inverse();
  return createShape("g", {
    class: "part-labels",
    transform: `matrix(${[a, b, c, d, e, f].join(" ")})`,
  });
}
function createShape(name, attributes) {
  const shape = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
  return shape;
}

function createLabel(name, { x, y, path, touchArea }) {
  const shown = showPartName(name);
  const label = createShape("g", {
    class: "part-label-mark",
    role: "button",
    "aria-label": `Partie ${shown} : renommer ou retirer`,
  });
  const text = createShape("text", { x, y, class: name.length > 2 ? "is-long" : "" });
  text.textContent = shown;
  label.append(
    createShape("path", { d: path }),
    createShape("rect", {
      x: x - TAB.width / 2,
      y: y - TAB.height / 2,
      width: TAB.width,
      height: TAB.height,
      rx: 6,
    }),
    text,
    createShape("rect", { ...touchArea, class: "touch-area" }),
  );
  // Ni choix de notes, ni défilement de la ligne.
  for (const type of ["pointerdown", "mousedown", "touchstart"]) {
    label.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
  }
  return label;
}

function openPartMenu({ part, isWritten, apply }) {
  const { first, name, barCount } = part;
  const names = NAMES.filter((candidate) => candidate !== name);
  const actions = names.map((candidate) => ({
    label: showPartName(candidate),
    action: () => apply((score) => renamePart(score, first, candidate)),
  }));
  if (first > 0) {
    actions.push({
      label: "Retirer ce repère",
      detail: "Ces mesures rejoignent la partie d’avant.",
      isDanger: true,
      action: () => apply((score) => deletePart(score, first)),
    });
  }
  if (isWritten) {
    actions.push({
      label: "Reconnaître les parties toutes seules",
      detail: "Oublie les noms et les repères que tu as choisis.",
      action: () => apply(resetParts),
    });
  }
  const s = barCount > 1 ? "s" : "";
  openActionSheet(`Partie ${showPartName(name)} · ${barCount} mesure${s}`, actions);
}
