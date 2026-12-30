/**
 * Recopie un morceau d'écran dans une image, tel que le navigateur l'a mis en page : fonds, contours
 * arrondis, textes et dessins. Les navigateurs ne savent pas le faire, et l'iPhone l'interdit par
 * les moyens détournés habituels. Limité à ce que contient une page de setlist ou une grille.
 */
import { last } from "../lists.js";
import { paintDrawing } from "./drawing-painter.js";

/** `content` d'un `::before` sans texte, tel que le navigateur le rend. */
const EMPTY_CONTENT = `""`;
const SIDES = ["Top", "Right", "Bottom", "Left"];

/**
 * Peint `element` et ce qu'il contient, aux coordonnées de l'écran. `isUnderlined` : un élément
 * autour souligne ce texte.
 */
export function paint(context, element, isUnderlined = false) {
  const style = getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden") return;
  context.save();
  context.globalAlpha *= Number(style.opacity);
  if (element.localName === "svg") paintDrawing(context, element);
  else {
    paintBox(context, element, style);
    paintRule(context, element);
    paintLabel(context, element);
    const hasLine = style.textDecorationLine.includes("underline");
    const isUnderlinedInside = hasLine || (isUnderlined && style.display === "inline");
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) paintText(context, node, style, isUnderlinedInside);
      else if (node.nodeType === Node.ELEMENT_NODE) paint(context, node, isUnderlinedInside);
    }
  }
  context.restore();
}

function paintBox(context, element, style) {
  const { left, top, width, height } = element.getBoundingClientRect();
  if (!width || !height) return;
  const borders = SIDES.map((side) => readBorder(style, side));
  const [{ width: border, color, isDashed }] = borders;
  const isEven = borders.every((other) => other.width === border);
  const inset = isEven ? border / 2 : 0;
  const box = {
    left: left + inset,
    top: top + inset,
    width: width - 2 * inset,
    height: height - 2 * inset,
  };
  traceRoundedBox(context, box, parseFloat(style.borderTopLeftRadius) || 0);
  context.fillStyle = style.backgroundColor;
  context.fill();
  if (!isEven) {
    paintSides(context, { left, top, width, height }, borders);
    return;
  }
  if (!border) return;
  context.strokeStyle = color;
  context.lineWidth = border;
  context.setLineDash(isDashed ? [border * 2, border * 2] : []);
  context.stroke();
  context.setLineDash([]);
}

/** Trait posé derrière un élément par son `::before`, comme celui qui longe une partie. */
function paintRule(context, element) {
  const rule = getComputedStyle(element, "::before");
  if (rule.content !== EMPTY_CONTENT || rule.position !== "absolute") return;
  const { left, top } = element.getBoundingClientRect();
  const box = [rule.left, rule.top, rule.width, rule.height].map(parseFloat);
  context.fillStyle = rule.backgroundColor;
  context.fillRect(left + box[0], top + box[1], box[2], box[3]);
}

/** Texte écrit au-dessus d'un élément par son `::before`, comme l'accord d'un mot. */
function paintLabel(context, element) {
  const label = getComputedStyle(element, "::before");
  if (label.display !== "block" || !/^(attr\(|"[^"])/.test(label.content)) return;
  const [, attribute] = /^attr\((.+)\)$/.exec(label.content) || [];
  const text = attribute ? element.getAttribute(attribute) : label.content.slice(1, -1);
  const { left, top } = element.getBoundingClientRect();
  setFont(context, label);
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } =
    context.measureText(text);
  const height = parseFloat(label.lineHeight) || ascent + descent;
  context.fillText(text, left, top + (height - ascent - descent) / 2 + ascent);
}

function setFont(context, { fontStyle, fontWeight, fontSize, fontFamily, color, letterSpacing }) {
  context.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
  context.letterSpacing = letterSpacing === "normal" ? "0px" : letterSpacing;
  context.fillStyle = color;
  context.textBaseline = "alphabetic";
}

function readBorder(style, side) {
  const line = style[`border${side}Style`];
  return {
    width: line === "none" ? 0 : parseFloat(style[`border${side}Width`]) || 0,
    color: style[`border${side}Color`],
    isDashed: line === "dashed",
  };
}

/** Contour différent d'un côté à l'autre, comme le trait entre deux accords. */
function paintSides(context, { left, top, width, height }, [up, right, down, start]) {
  const fill = (border, ...box) => {
    context.fillStyle = border.color;
    if (border.width) context.fillRect(...box);
  };
  fill(up, left, top, width, up.width);
  fill(right, left + width - right.width, top, right.width, height);
  fill(down, left, top + height - down.width, width, down.width);
  fill(start, left, top, start.width, height);
}

function traceRoundedBox(context, { left, top, width, height }, wantedRadius) {
  const radius = Math.min(wantedRadius, width / 2, height / 2);
  const right = left + width;
  const bottom = top + height;
  context.beginPath();
  context.moveTo(left + radius, top);
  context.arcTo(right, top, right, bottom, radius);
  context.arcTo(right, bottom, left, bottom, radius);
  context.arcTo(left, bottom, left, top, radius);
  context.arcTo(left, top, right, top, radius);
  context.closePath();
}

function paintText(context, node, style, isUnderlined) {
  setFont(context, style);
  const isVertical = style.writingMode.startsWith("vertical");
  for (const { text: written, left, top, width, height } of splitLines(node, isVertical)) {
    const text = style.textTransform === "uppercase" ? written.toLocaleUpperCase() : written;
    const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } =
      context.measureText(text);
    if (isVertical) {
      paintUpwards(context, text, { x: left + width / 2, y: top + height / 2, ascent, descent });
      continue;
    }
    const baseline = top + (height - ascent - descent) / 2 + ascent;
    context.fillText(text, left, baseline);
    if (!isUnderlined) continue;
    const thickness = Math.max(1, parseFloat(style.fontSize) / 16);
    context.fillRect(left, baseline + 2 * thickness, width, thickness);
  }
}

/** Nom de partie écrit de bas en haut. */
function paintUpwards(context, text, { x, y, ascent, descent }) {
  context.save();
  context.translate(x, y);
  context.rotate(-Math.PI / 2);
  context.textAlign = "center";
  context.fillText(text, 0, (ascent - descent) / 2);
  context.restore();
}

/** Les lignes que le navigateur a faites d'un texte, chacune avec sa place. */
function splitLines(node, isVertical) {
  const range = document.createRange();
  const lines = [];
  let start = 0;
  for (const character of node.data) {
    range.setStart(node, start);
    start += character.length;
    range.setEnd(node, start);
    const box = range.getClientRects()[0];
    const isCollapsed = !box || (!character.trim() && !(isVertical ? box.height : box.width));
    if (isCollapsed) continue;
    const line = last(lines);
    const isSameLine =
      line &&
      (isVertical
        ? Math.abs(box.left - line.left) < box.width / 2
        : Math.abs(box.top - line.top) < box.height / 2);
    if (isSameLine) {
      line.text += character.trim() ? character : " ";
      if (isVertical) extendUpwards(line, box);
      else line.width = box.right - line.left;
    } else {
      const { left, top, width, height } = box;
      lines.push({ text: character, left, top, width, height });
    }
  }
  return lines;
}

function extendUpwards(line, { top, bottom }) {
  const end = Math.max(line.top + line.height, bottom);
  line.top = Math.min(line.top, top);
  line.height = end - line.top;
}
