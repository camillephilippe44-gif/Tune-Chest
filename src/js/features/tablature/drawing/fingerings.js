/** Doigtés de tin whistle : les signes ●, ◐ et ○ écrits par abcjs deviennent des trous bien nets. */
import { createShape } from "./svg.js";

const HOLES = "●◐○";
const RADIUS = 4.4;
/** Du coin du texte au centre du trou, sous la tête de la note. */
const CENTER = { x: 5, y: -4 };

export function drawFingerings(drawing) {
  for (const text of drawing.querySelectorAll("text.abcjs-annotation")) {
    const sign = text.textContent.trim();
    if (sign.length === 1 && HOLES.includes(sign)) text.replaceWith(createHole(text, sign));
  }
}

function createHole(text, sign) {
  const x = Number(text.getAttribute("x")) + CENTER.x;
  const y = Number(text.getAttribute("y")) + CENTER.y;
  const hole = createShape("g", { class: `${text.getAttribute("class")} whistle-hole` });
  const circle = createShape("circle", { cx: x, cy: y, r: RADIUS });
  circle.classList.toggle("is-closed", sign === "●");
  hole.append(circle);
  if (sign === "◐") {
    const half = `M${x} ${y - RADIUS}a${RADIUS} ${RADIUS} 0 0 0 0 ${2 * RADIUS}z`;
    hole.append(createShape("path", { d: half }));
  }
  return hole;
}
