/** Fenêtre où l'on touche les lignes de la grille, ou de la partition, à montrer dans le Live. */
import { displayTitle, fitGrids } from "../../bridges/live-view.js";
import { choosePieces, getPieces } from "../../services/my-live.js";
import { GRID } from "../../services/my-practice.js";
import { openDialog } from "../../shared/dom.js";
import { createScore, drawScores } from "./scores.js";
import { render } from "./templates.js";

/** `sources` : voir sources.js. */
export function openPieces({ key, part, sources, onClose }) {
  const { refs } = render("live-pieces");
  const names = sources.flatMap((source) => source.names);
  const chosen = new Set(getPieces(key, part).filter((name) => names.includes(name)));
  const pieces = new Map();
  const close = openDialog(refs.dialog, () => {
    const kept = names.filter((name) => chosen.has(name));
    choosePieces(key, part, kept.length === names.length ? [] : kept);
    onClose();
  });

  refs.title.textContent = part === GRID ? "Partie de la grille" : "Partie de la partition";
  refs.pieces.append(...sources.flatMap(createSource));
  refs.done.addEventListener("click", close);
  refs.reset.addEventListener("click", () => {
    chosen.clear();
    showChosen();
  });
  showChosen();
  drawScores(refs.dialog);
  fitGrids(refs.dialog);

  function createSource(source) {
    const elements = source.names.map((name) => createPiece(name, source));
    if (!source.title || !elements.length) return elements;
    const heading = document.createElement("b");
    heading.translate = false;
    heading.textContent = displayTitle(source.title);
    return [heading, ...elements];
  }

  function createPiece(name, { draw }) {
    const { piece, content } = render("live-piece").refs;
    const drawing = draw([name]);
    content.append(part === GRID ? drawing : createScore(drawing, { isExcerpt: true }));
    pieces.set(name, piece);
    piece.addEventListener("click", () => toggle(name));
    piece.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      toggle(name);
    });
    return piece;
  }

  function toggle(name) {
    if (!chosen.delete(name)) chosen.add(name);
    showChosen();
  }

  function showChosen() {
    for (const [name, piece] of pieces) {
      piece.classList.toggle("on", chosen.has(name));
      piece.ariaPressed = String(chosen.has(name));
    }
    refs.reset.hidden = !chosen.size;
  }
}
