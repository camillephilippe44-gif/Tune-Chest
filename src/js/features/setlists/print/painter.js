/**
 * Recopie un morceau d'écran dans une image, tel que le navigateur l'a mis en page : fonds, contours
 * arrondis, textes et dessins. Les navigateurs ne savent pas le faire, et l'iPhone l'interdit par
 * les moyens détournés habituels. Limité à ce qu'une page de setlist contient.
 */
import { last } from "../../../shared/lists.js";

/** Peint `element` et ce qu'il contient, aux coordonnées de l'écran. */
export function paint(context, element) {
  const style = getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden") return;
  context.save();
  context.globalAlpha *= Number(style.opacity);
  if (element.localName === "svg") paintDrawing(context, element, style);
  else {
    paintBox(context, element, style);
    for (const node of element.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) paintText(context, node, style);
      else if (node.nodeType === Node.ELEMENT_NODE) paint(context, node);
    }
  }
  context.restore();
}

function paintBox(context, element, style) {
  const border = parseFloat(style.borderTopWidth) || 0;
  const hasBorder = border > 0 && style.borderTopStyle !== "none";
  const { left, top, width, height } = element.getBoundingClientRect();
  if (!width || !height) return;
  const inset = hasBorder ? border / 2 : 0;
  const box = {
    left: left + inset,
    top: top + inset,
    width: width - 2 * inset,
    height: height - 2 * inset,
  };
  traceRoundedBox(context, box, parseFloat(style.borderTopLeftRadius) || 0);
  context.fillStyle = style.backgroundColor;
  context.fill();
  if (!hasBorder) return;
  context.strokeStyle = style.borderTopColor;
  context.lineWidth = border;
  context.stroke();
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

function paintText(context, node, style) {
  const { fontStyle, fontWeight, fontSize, fontFamily, color } = style;
  context.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
  context.fillStyle = color;
  context.textBaseline = "alphabetic";
  for (const { text, left, top, height } of splitLines(node)) {
    const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } =
      context.measureText(text);
    context.fillText(text, left, top + (height - ascent - descent) / 2 + ascent);
  }
}

/** Les lignes que le navigateur a faites d'un texte, chacune avec sa place. */
function splitLines(node) {
  const range = document.createRange();
  const lines = [];
  let start = 0;
  for (const character of node.data) {
    range.setStart(node, start);
    start += character.length;
    range.setEnd(node, start);
    const box = range.getClientRects()[0];
    const isCollapsed = !box || (!box.width && !character.trim());
    if (isCollapsed) continue;
    const line = last(lines);
    const isSameLine = line && Math.abs(box.top - line.top) < box.height / 2;
    if (isSameLine) line.text += character.trim() ? character : " ";
    else lines.push({ text: character, left: box.left, top: box.top, height: box.height });
  }
  return lines;
}

/** Dessin fait de tracés, comme la flèche « Enchaîner ». */
function paintDrawing(context, svg, style) {
  const { left, top, width, height } = svg.getBoundingClientRect();
  const { width: ownWidth, height: ownHeight } = svg.viewBox.baseVal;
  const scale = Math.min(width / ownWidth, height / ownHeight);
  context.translate(left + (width - ownWidth * scale) / 2, top + (height - ownHeight * scale) / 2);
  context.scale(scale, scale);
  context.strokeStyle = style.stroke;
  context.lineWidth = parseFloat(style.strokeWidth);
  context.lineCap = style.strokeLinecap;
  context.lineJoin = style.strokeLinejoin;
  for (const path of svg.querySelectorAll("path")) {
    context.stroke(new Path2D(path.getAttribute("d")));
  }
}
