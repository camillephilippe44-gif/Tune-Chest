/** Index alphabétique à droite de la liste des musiciens. */
import { createLetterBar } from "../../shared/letter-bar/letter-bar.js";
import { LETTERS, OTHER_LETTER } from "../../shared/letter-bar/letters.js";

const MIN_SECTIONS = 3;
const MIN_MUSICIANS = 14;
const SPACE_ABOVE = 70;

/** Les titres de la liste sont repérés par `data-az="lettre"`, les musiciens par `data-mu`. */
export function mountLetterBar(list) {
  document.getElementById("azbar")?.remove();
  const headings = new Map();
  for (const heading of list.querySelectorAll("[data-az]")) {
    if (!headings.has(heading.dataset.az)) headings.set(heading.dataset.az, heading);
  }
  const count = list.querySelectorAll("[data-mu]").length;
  if (headings.size < MIN_SECTIONS || count < MIN_MUSICIANS) return;

  const present = new Set(headings.keys());
  const { bar } = createLetterBar({
    letters: [...LETTERS, OTHER_LETTER],
    present,
    listReachable: () => present,
    onLetter(letter) {
      const top = headings.get(letter).getBoundingClientRect().top + window.scrollY - SPACE_ABOVE;
      window.scrollTo({ top, behavior: "auto" });
    },
  });
  document.getElementById("v").append(bar);
}
