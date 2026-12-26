/** Variations d'une partition : notes rouges ajoutées au dessin d'abcjs, et leur explication. */
import { hasVariations, INSERTION, listVariations, REPLACEMENT } from "../abc/variations.js";
import { getAccidentalSign, readPitch } from "../abc/pitches.js";
import { render } from "./templates.js";

const SVG = "http://www.w3.org/2000/svg";
/** Hauteur d'un degré dans le dessin d'abcjs. */
const STEP = 3.875;
/** Degrés des lignes du bas et du haut de la portée : mi et fa. */
const BOTTOM_LINE = 2;
const TOP_LINE = 10;
const LEDGER_MARGIN = 3;
const INSERTED_SCALE = 0.75;
/** Place de la note ajoutée quand rien ne la suit sur la ligne. */
const END_GAP = 22;
/** Aperçus de quelques mesures : ils n'ont pas la place d'une explication. */
const PREVIEWS = ".tc4, .result-score, .found-tune-score, .review-opening, .sprv:not(.is-full)";
const LEGEND = "score-legend";

export function drawVariations(element, visual, abc) {
  if (element.nextElementSibling?.matches(`.${LEGEND}`)) element.nextElementSibling.remove();
  if (!visual || !hasVariations(abc)) return;
  const kinds = new Set();
  for (const { note, next } of listNotes(visual)) {
    const variations = listVariations(abc.slice(note.startChar, note.endChar));
    for (const variation of variations) {
      if (drawVariation(note, next, variation)) kinds.add(variation.kind);
    }
  }
  if (kinds.size && !element.matches(PREVIEWS)) element.after(createLegend(kinds));
}

/** Notes dessinées, avec l'élément qui les suit sur la même ligne. */
function listNotes({ lines = [] }) {
  return lines
    .flatMap(({ staff = [] }) => staff)
    .filter(({ clef }) => clef?.type !== "TAB")
    .flatMap(({ voices = [] }) => voices)
    .flatMap((elements) =>
      elements.map((note, index) => ({ note, next: elements[index + 1]?.abselem })),
    )
    .filter(({ note }) => note.el_type === "note" && note.abselem?.heads?.[0]?.graphelem);
}

function drawVariation({ abselem }, next, variation) {
  const [head] = abselem.heads;
  const { parentNode: shape } = head.graphelem;
  if (!shape?.parentNode) return false;
  const pitch = readPitch(variation.letter, variation.octave);
  const box = head.graphelem.getBBox();
  const layer = createShape("g", { class: "score-variation" });
  const draw = variation.kind === INSERTION ? drawInserted : drawReplacement;
  draw(layer, { abselem, head, next, box, pitch });
  drawAccidental(layer, variation, layer.dataset);
  shape.parentNode.append(layer);
  return true;
}

/** Au-dessus ou en dessous de la note noire ; à côté si les deux têtes se toucheraient. */
function drawReplacement(layer, { abselem, head, box, pitch }) {
  const isTouching = abselem.heads.some((other) => Math.abs(other.pitch - pitch) < 2);
  const shift = isTouching ? box.width - 0.5 : 0;
  const x = box.x + shift;
  const y = getMiddle(box) - (pitch - head.pitch) * STEP;
  drawLedgers(layer, { pitch, x, width: box.width, y });
  layer.append(cloneHead(head, `translate(${shift} ${y - getMiddle(box)})`));
  Object.assign(layer.dataset, { left: isTouching ? box.x : x, y });
}

/** Petite note entre parenthèses, à mi-chemin de la note suivante. */
function drawInserted(layer, { head, next, box, pitch }) {
  const right = box.x + box.width;
  const nextLeft = next && next.x > right ? next.x : right + END_GAP;
  const x = (right + nextLeft) / 2;
  const y = getMiddle(box) - (pitch - head.pitch) * STEP;
  const half = (box.width * INSERTED_SCALE) / 2;
  drawLedgers(layer, { pitch, x: x - half, width: half * 2, y });
  const center = `${-box.x - box.width / 2} ${-getMiddle(box)}`;
  const place = `translate(${x} ${y}) scale(${INSERTED_SCALE}) translate(${center})`;
  layer.append(
    cloneHead(head, place),
    createParenthesis(x - half - 1, y, -1),
    createParenthesis(x + half + 1, y, 1),
  );
  Object.assign(layer.dataset, { left: x - half - 3, y });
}

const getMiddle = ({ y, height }) => y + height / 2;

function cloneHead({ graphelem }, transform) {
  const head = createShape("path", { d: graphelem.getAttribute("d"), transform });
  return head;
}

function createParenthesis(x, y, side) {
  const curve = `M${x} ${y - 6}Q${x + side * 4} ${y} ${x} ${y + 6}`;
  return createShape("path", { d: curve, class: "variation-line" });
}

/** Petites lignes des notes écrites hors de la portée. */
function drawLedgers(layer, { pitch, x, width, y }) {
  const degrees = [];
  for (let degree = TOP_LINE + 2; degree <= pitch; degree += 2) degrees.push(degree);
  for (let degree = BOTTOM_LINE - 2; degree >= pitch; degree -= 2) degrees.push(degree);
  for (const degree of degrees) {
    const height = y - (degree - pitch) * STEP;
    const d = `M${x - LEDGER_MARGIN} ${height}H${x + width + LEDGER_MARGIN}`;
    layer.append(createShape("path", { d, class: "variation-line" }));
  }
}

function drawAccidental(layer, { accidental }, { left, y }) {
  if (!accidental) return;
  const text = createShape("text", { x: Number(left) - 1, y: Number(y) + 4 });
  text.textContent = getAccidentalSign(accidental);
  layer.append(text);
}

function createShape(name, attributes) {
  const shape = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
  return shape;
}

/** Sous la partition, pour qui ne connaît pas cette façon d'écrire. */
function createLegend(kinds) {
  const { legend, replacement, insertion } = render("legend").refs;
  if (!kinds.has(REPLACEMENT)) replacement.remove();
  if (!kinds.has(INSERTION)) insertion.remove();
  return legend;
}
