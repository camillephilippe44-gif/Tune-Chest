/** Dessine deux ornements (∿ et ⎍) que les polices de l'iPhone n'ont pas. */
const SVG = "http://www.w3.org/2000/svg";
const WIDTH = 9;
const HEIGHT = 11;
/** Hauteur d'une lettre pour laquelle le dessin est à l'échelle 1. */
const TEXT_HEIGHT = 13;
const DRAWINGS = {
  "∿": "M0,11 L0,3 Q0,0 2.25,0 Q4.5,0 4.5,3 L4.5,8 Q4.5,11 6.75,11 Q9,11 9,8 L9,0",
  "⎍": "M0,11 L0,0 L4.5,0 L4.5,11 L9,11 L9,0",
};

export function drawOrnaments(root) {
  for (const text of root.querySelectorAll("svg text")) {
    const drawing = DRAWINGS[text.textContent.trim()];
    if (drawing && !text.dataset.orn) replaceText(text, drawing);
  }
}

function replaceText(text, drawing) {
  text.dataset.orn = "1";
  let box;
  try {
    box = text.getBBox();
  } catch {
    return; // partition pas encore affichée : le texte reste
  }
  const scale = Math.max(0.8, Math.min(1.6, (box.height || TEXT_HEIGHT + 1) / TEXT_HEIGHT));
  const x = box.x + box.width / 2 - (WIDTH * scale) / 2;
  const y = box.y + box.height - HEIGHT * scale - 1;
  const path = document.createElementNS(SVG, "path");
  const attributes = {
    d: drawing,
    fill: "none",
    stroke: text.getAttribute("fill") || "currentColor",
    "stroke-width": String(1.4 / scale),
    "stroke-linejoin": "round",
    "stroke-linecap": "round",
    transform: `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${scale.toFixed(3)})`,
    class: "tc-orn",
  };
  for (const [name, value] of Object.entries(attributes)) path.setAttribute(name, value);
  text.setAttribute("opacity", "0");
  text.after(path);
}
