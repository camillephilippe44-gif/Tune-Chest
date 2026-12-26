/** Accolades des parties dans l'éditeur : toucher une lettre permet de la changer. */
import { openActionSheet } from "../../../bridges/songs.js";
import { readParts } from "../../../shared/abc/parts.js";
import { drawPartBraces, showPartName } from "../../../shared/score-view/part-braces.js";
import { deletePart, renamePart, resetParts } from "./operations/parts.js";

const NAMES = ["A", "A'", "B", "B'", "C", "C'", "D", "D'"];

/** `apply` reçoit l'opération choisie dans le menu. */
export function drawPartLabels(paper, { abc, notes }, { isLine, apply }) {
  const svg = paper.querySelector("svg");
  if (!svg || !notes.length || /^V:/m.test(abc)) return;
  const score = readParts(abc);
  for (const { part, label } of drawPartBraces(svg, score, notes, { isLine })) {
    label.setAttribute("role", "button");
    label.setAttribute("aria-label", `Partie ${showPartName(part.name)} : renommer ou retirer`);
    label.addEventListener("click", (event) => {
      event.stopPropagation();
      openPartMenu({ part, isWritten: score.isWritten, apply });
    });
    // Ni choix de notes, ni défilement de la ligne.
    for (const type of ["pointerdown", "mousedown", "touchstart"]) {
      label.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
    }
  }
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
