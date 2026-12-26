/** Accolades dans l'éditeur : toucher une lettre permet de la changer. */
import { openActionSheet } from "../../../bridges/songs.js";
import { readBraces } from "../../../shared/abc/parts.js";
import { describeBrace, drawPartBraces } from "../../../shared/score-view/part-braces.js";
import { BRACE_NAMES, showBraceChoice } from "./brace-choice.js";
import { removeAllBraces, removeBrace, renameBrace } from "./operations/braces.js";

/** `apply` reçoit l'opération choisie dans le menu. */
export function drawPartLabels(paper, { abc, notes }, { isLine, apply }) {
  const svg = paper.querySelector("svg");
  if (!svg || !notes.length || /^V:/m.test(abc)) return;
  const { braces, measures } = readBraces(abc);
  const labels = drawPartBraces(svg, { parts: braces, measures }, notes, { isLine });
  for (const { part, label } of labels) {
    label.setAttribute("role", "button");
    label.setAttribute("aria-label", `${describeBrace(part.name)} : renommer ou retirer`);
    label.addEventListener("click", (event) => {
      event.stopPropagation();
      openBraceMenu({ brace: part, braceCount: braces.length, apply });
    });
    // Ni choix de notes, ni défilement de la ligne.
    for (const type of ["pointerdown", "mousedown", "touchstart"]) {
      label.addEventListener(type, (event) => event.stopPropagation(), { passive: true });
    }
  }
}

function openBraceMenu({ brace, braceCount, apply }) {
  const { first, name, barCount } = brace;
  const names = BRACE_NAMES.filter((candidate) => candidate !== name);
  const actions = names.map((candidate) => ({
    label: showBraceChoice(candidate),
    action: () => apply((score) => renameBrace(score, first, candidate)),
  }));
  actions.push({
    label: "Retirer cette accolade",
    isDanger: true,
    action: () => apply((score) => removeBrace(score, first)),
  });
  if (braceCount > 1) {
    actions.push({
      label: "Retirer toutes les accolades",
      isDanger: true,
      action: () => apply(removeAllBraces),
    });
  }
  const s = barCount > 1 ? "s" : "";
  openActionSheet(`${describeBrace(name)} · ${barCount} mesure${s}`, actions);
}
