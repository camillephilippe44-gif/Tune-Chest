/**
 * Parties repliables d'une page de suite ou de chanson. Celles qu'on ouvre le restent, sur cet
 * appareil, d'une page à l'autre : `view.fo` garde leurs lettres.
 */
import { fitSlantedCells } from "../../../bridges/sheet.js";
import { updateView, view } from "../store.js";

/** Au départ, seule la grille est ouverte. */
const DEFAULT_OPEN = "g";
const getOpen = () => view.fo ?? DEFAULT_OPEN;

/** Chaque `<details data-fold="lettre">` ; `hints` : ce qui se lit sans déplier, `{ lettre: texte }`. */
export function mountPageParts(root, hints) {
  for (const part of root.querySelectorAll("details[data-fold]")) {
    const { fold: letter } = part.dataset;
    part.open = getOpen().includes(letter);
    part.querySelector(".band-fold-hint").textContent = hints[letter] || "";
    part.addEventListener("toggle", () => {
      const others = getOpen().replace(letter, "");
      updateView({ fo: part.open ? others + letter : others });
      // Une grille ne se mesure que si elle est visible.
      if (part.open) fitSlantedCells(part);
    });
  }
}

/** Le début d'une note, sur une ligne. */
export const summarizeNote = (text) =>
  String(text || "")
    .trim()
    .split("\n")[0];
export const countLinks = (links) => (links?.length ? `🔗 ${links.length}` : "");
