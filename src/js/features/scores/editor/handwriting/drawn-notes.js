/** Notes posées au stylet, dessinées tout de suite, avant d'entrer dans la partition. */
import { namePitch } from "../../../../shared/abc/pitches.js";

const SVG = "http://www.w3.org/2000/svg";
/** Tailles en interlignes. */
const HEAD = { rx: 0.66, ry: 0.45 };
const RING = { rx: 0.58, ry: 0.36, "stroke-width": 0.18 };
const LEAN = -20;
const LEDGER = { reach: 1.05, width: 0.12 };
const STEM = { side: 0.6, height: 3.2, width: 0.13 };
const FLAG = { step: 0.8, path: "c.1 .9 1.3 1 .9 2.2" };
const REST = "M-.3-1.3l.7.8-.7.7.7.8c-.6-.2-.9.1-.5.6";
const BOTTOM_LINE = 4;
export const MIDDLE_LINE = 2;
const SIGN_SIZE = 1.9;
const SIGNS = { "^": "♯", _: "♭", "=": "♮" };
/** Le nom de la note, au-dessus du stylet pour que la main ne le cache pas. */
const NAME_HEIGHT = 4.6;

/**
 * `note` : `{ kind, x, y, pitch, length, accidental, isTriplet, isFree }`, où `x` est en pixels et `y` en
 * interlignes. `isAimed` : le stylet la tient encore, son nom est écrit.
 */
export function drawNote(note, { top, gap }, { isAimed = false } = {}) {
  const layer = create("svg", { class: "written-ink" });
  const place = create("g", { transform: `translate(${note.x} ${top}) scale(${gap})` });
  place.append(...(DRAWINGS[note.kind] || drawSounding)(note));
  layer.append(place);
  const write = (text, x, y, size) =>
    layer.append(
      create(
        "text",
        {
          class: "drawn-text",
          x: note.x + x * gap,
          y: top + y * gap,
          "font-size": size * gap,
        },
        text,
      ),
    );
  if (note.accidental) write(SIGNS[note.accidental], -1.4, note.y + 0.6, SIGN_SIZE);
  if (note.isTriplet) write("3", 0, Math.min(note.y, MIDDLE_LINE) - STEM.height - 0.5, 1.3);
  if (isAimed && note.kind === "note") {
    write(namePitch(note.pitch, note.accidental), 0, note.y - NAME_HEIGHT, SIGN_SIZE);
  }
  document.body.append(layer);
  return layer;
}

const DRAWINGS = {
  bar: () => [drawLine(0, 0, 0, BOTTOM_LINE, STEM.width)],
  rest: ({ length }) => [
    create("path", {
      class: "drawn-line",
      transform: `translate(0 ${MIDDLE_LINE})`,
      d: REST,
      "stroke-width": 0.22,
    }),
    ...drawDot(MIDDLE_LINE, length),
  ],
};

function drawSounding({ y, length, isFree }) {
  const duration = length[0] / length[1];
  const isHollow = duration >= 1 / 2;
  const head = create("ellipse", {
    ...(isHollow ? RING : HEAD),
    class: isHollow ? "drawn-line" : "drawn-head",
    transform: `translate(0 ${y}) rotate(${LEAN})`,
  });
  const shapes = [...listLedgers(y), head, ...drawDot(y, length)];
  // Durée pas encore calculée : le rond seul.
  if (duration >= 1 || isFree) return shapes;
  const isUp = y >= MIDDLE_LINE;
  const side = isUp ? STEM.side : -STEM.side;
  const end = y + (isUp ? -STEM.height : STEM.height);
  shapes.push(drawLine(side, y, side, end, STEM.width));
  const flagCount = duration < 1 / 8 ? 2 : Number(duration < 1 / 4);
  for (let index = 0; index < flagCount; index++) {
    const from = index * FLAG.step;
    shapes.push(
      create("path", {
        class: "drawn-line",
        transform: `translate(${side} ${isUp ? end + from : end - from}) scale(1 ${isUp ? 1 : -1})`,
        d: `M0 0${FLAG.path}`,
        "stroke-width": 0.2,
      }),
    );
  }
  return shapes;
}

const drawDot = (y, [count]) =>
  count === 3 ? [create("circle", { class: "drawn-head", cx: 1.15, cy: y - 0.25, r: 0.2 })] : [];

/** Petites lignes des notes posées au-dessus ou au-dessous de la portée. */
function listLedgers(y) {
  const lines = [];
  for (let line = -1; line >= y; line--) lines.push(line);
  for (let line = BOTTOM_LINE + 1; line <= y; line++) lines.push(line);
  return lines.map((line) => drawLine(-LEDGER.reach, line, LEDGER.reach, line, LEDGER.width));
}
const drawLine = (x1, y1, x2, y2, width) =>
  create("line", { class: "drawn-line", x1, y1, x2, y2, "stroke-width": width });

function create(name, attributes, text = "") {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.textContent = text;
  return element;
}
