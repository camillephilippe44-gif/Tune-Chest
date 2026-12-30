/** Recopie un dessin SVG dans une image : tracés, lignes, cercles, rectangles et textes. */
const SHAPES = ["path", "line", "circle", "rect", "text"];
const ALIGNMENTS = { start: "left", middle: "center", end: "right" };
/** Entre deux lignes d'un même texte. */
const LINE_HEIGHT = 1.2;

export function paintDrawing(context, svg) {
  context.save();
  placeDrawing(context, svg);
  paintInside(context, svg);
  context.restore();
}

function paintInside(context, parent) {
  for (const shape of parent.children) {
    const isNested = shape.localName === "svg";
    if (!isNested && shape.localName !== "g" && !SHAPES.includes(shape.localName)) continue;
    const { display, visibility } = getComputedStyle(shape);
    if (display === "none" || visibility === "hidden") continue;
    context.save();
    if (isNested) placeNestedDrawing(context, shape);
    if (isNested || shape.localName === "g") paintInside(context, shape);
    else if (shape.localName === "text") paintLetters(context, shape);
    else paintShape(context, shape);
    context.restore();
  }
}

/** Dessin posé dans un autre, comme un diagramme sur une portée. */
function placeNestedDrawing(context, svg) {
  const { x, y, width, height } = svg.viewBox.baseVal;
  const read = (name) => readNumber(svg, name);
  context.translate(read("x"), read("y"));
  context.scale(read("width") / width, read("height") / height);
  context.translate(-x, -y);
}

/** Passe des coordonnées de l'écran à celles du dessin, `viewBox`. */
function placeDrawing(context, svg) {
  const { left, top, width, height } = svg.getBoundingClientRect();
  const { x, y, width: ownWidth, height: ownHeight } = svg.viewBox.baseVal;
  const alignment = svg.getAttribute("preserveAspectRatio") || "";
  if (alignment === "none") {
    context.translate(left, top);
    context.scale(width / ownWidth, height / ownHeight);
  } else {
    const scale = Math.min(width / ownWidth, height / ownHeight);
    const spare = height - ownHeight * scale;
    context.translate(
      left + (alignment.includes("xMin") ? 0 : (width - ownWidth * scale) / 2),
      top + spare * getHeightShare(alignment),
    );
    context.scale(scale, scale);
  }
  context.translate(-x, -y);
}

/** Part de la place libre laissée au-dessus du dessin. */
function getHeightShare(alignment) {
  if (alignment.includes("YMin")) return 0;
  return alignment.includes("YMax") ? 1 : 0.5;
}

function paintShape(context, shape) {
  const style = getComputedStyle(shape);
  const path = createPath(shape);
  if (shape.localName !== "line" && style.fill !== "none") {
    context.fillStyle = style.fill;
    context.fill(path);
  }
  if (style.stroke === "none") return;
  context.strokeStyle = style.stroke;
  context.lineWidth = parseFloat(style.strokeWidth);
  context.lineCap = style.strokeLinecap;
  context.lineJoin = style.strokeLinejoin;
  if (style.vectorEffect === "non-scaling-stroke") strokeAtScreenWidth(context, shape);
  else context.stroke(path);
}

/** Trait d'épaisseur constante, même si le dessin est étiré. */
function strokeAtScreenWidth(context, line) {
  const inside = context.getTransform();
  const [start, end] = ["1", "2"].map((side) =>
    inside.transformPoint({ x: readNumber(line, `x${side}`), y: readNumber(line, `y${side}`) }),
  );
  context.restore();
  const back = context.getTransform().inverse();
  const [from, to] = [start, end].map((point) => back.transformPoint(point));
  const { stroke, strokeWidth } = getComputedStyle(line);
  context.save();
  context.strokeStyle = stroke;
  context.lineWidth = parseFloat(strokeWidth);
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.lineTo(to.x, to.y);
  context.stroke();
}

const readNumber = (shape, name) => Number(shape.getAttribute(name)) || 0;

function createPath(shape) {
  const read = (name) => readNumber(shape, name);
  if (shape.localName === "path") return new Path2D(shape.getAttribute("d"));
  const path = new Path2D();
  if (shape.localName === "circle") path.arc(read("cx"), read("cy"), read("r"), 0, 2 * Math.PI);
  else if (shape.localName === "rect")
    path.rect(read("x"), read("y"), read("width"), read("height"));
  else {
    path.moveTo(read("x1"), read("y1"));
    path.lineTo(read("x2"), read("y2"));
  }
  return path;
}

function paintLetters(context, text) {
  const { fontStyle, fontWeight, fontSize, fontFamily, fill, textAnchor } = getComputedStyle(text);
  context.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
  context.fillStyle = fill;
  context.textAlign = ALIGNMENTS[textAnchor];
  const lines = text.children.length ? [...text.children] : [text];
  lines.forEach((line, index) => {
    const x = readNumber(line, "x") || readNumber(text, "x");
    const y = readNumber(text, "y") + index * LINE_HEIGHT * parseFloat(fontSize);
    context.fillText(line.textContent, x, y);
  });
}
