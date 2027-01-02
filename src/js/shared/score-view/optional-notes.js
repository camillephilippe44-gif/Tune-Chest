/** Parenthèses autour des notes que l'on peut ne pas jouer, et leur explication sous la partition. */
import { isOptional } from "../abc/optional-notes.js";
import { render } from "./templates.js";

const SVG = "http://www.w3.org/2000/svg";
const GAP = 1.5;
const CURVE = 4;
/** Ce que la parenthèse dépasse au-dessus et en dessous des notes. */
const OVERHANG = 3.5;
/** Aperçus de quelques mesures : ils n'ont pas la place d'une explication. */
export const PREVIEWS =
  ".tc4, .result-score, .found-tune-score, .review-opening, .sprv:not(.is-full)";
const LEGEND = "score-legend";

export function drawOptionalNotes(element, visual, abc) {
  if (element.nextElementSibling?.matches(`.${LEGEND}`)) element.nextElementSibling.remove();
  if (!visual || !isOptional(abc)) return;
  const groups = listGroups(visual, abc);
  groups.forEach(drawParentheses);
  if (groups.length && !element.matches(PREVIEWS)) {
    element.after(render("legend").refs.legend);
  }
}

/** Notes marquées qui se suivent sur une même ligne. */
function listGroups({ lines = [] }, abc) {
  const groups = [];
  const voices = lines
    .flatMap(({ staff = [] }) => staff)
    .filter(({ clef }) => clef?.type !== "TAB")
    .flatMap(({ voices: found = [] }) => found);
  for (const elements of voices) {
    let group = null;
    for (const { el_type: type, startChar, endChar, abselem } of elements) {
      if (type !== "note") continue;
      if (!isOptional(abc.slice(startChar, endChar))) {
        group = null;
      } else if (abselem?.elemset?.[0]) {
        if (!group) groups.push((group = []));
        group.push(abselem);
      }
    }
  }
  return groups;
}

function drawParentheses(group) {
  const boxes = group.flatMap(listHeadBoxes);
  const [first] = group;
  const lastBoxes = listHeadBoxes(group[group.length - 1]);
  const top = Math.min(...boxes.map(({ y }) => y)) - OVERHANG;
  const bottom = Math.max(...boxes.map(({ y, height }) => y + height)) + OVERHANG;
  const left = Math.min(...listBoxes(first, "path").map(({ x }) => x)) - GAP;
  const right = Math.max(...lastBoxes.map(({ x, width }) => x + width)) + GAP;
  const layer = createShape("g", { class: "score-parentheses" });
  layer.append(createCurve(left, -CURVE, top, bottom), createCurve(right, CURVE, top, bottom));
  first.elemset[0].parentNode.append(layer);
}

/** Têtes de la note et points de durée ; un silence n'a que son dessin. */
function listHeadBoxes(note) {
  const shapes = (note.heads || []).map(({ graphelem }) => graphelem).filter(Boolean);
  if (!shapes.length) return listBoxes(note, "path");
  return [...shapes.map((shape) => shape.getBBox()), ...listBoxes(note, '[data-name^="dots"]')];
}
const listBoxes = ({ elemset }, selector) =>
  [...elemset[0].querySelectorAll(selector)].map((shape) => shape.getBBox());

function createCurve(x, depth, top, bottom) {
  const middle = (top + bottom) / 2;
  return createShape("path", { d: `M${x} ${top}Q${x + depth} ${middle} ${x} ${bottom}` });
}
function createShape(name, attributes) {
  const shape = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) shape.setAttribute(key, value);
  return shape;
}
