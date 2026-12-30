/** Nom d'une partie dans sa pastille : le texte prend la taille qui y tient, sur une seule ligne. */
import { setCssVariables } from "../dom.js";
import { measureText } from "./text-width.js";

/** Au-delà, en fois la taille du texte, le nom serait trop petit à plat : il s'écrit de bas en haut. */
const WIDEST_FLAT = 2;
/** Une ligne de grille ne suffit plus : sur deux lignes. */
const LONGEST_ON_ONE_LINE = 3.4;

const showName = (name) => name.replace(/['’]/g, "′");

/** `rows` : nombre de lignes de la grille que la pastille peut longer. */
export function createPartPill(name, rows = 1) {
  const pill = document.createElement("span");
  const text = document.createElement("span");
  const width = measureText(showName(name));
  pill.className = "part-pill";
  pill.classList.toggle("is-vertical", width > WIDEST_FLAT);
  pill.classList.toggle("is-folded", width > LONGEST_ON_ONE_LINE * rows && /\s/.test(name));
  pill.translate = false;
  text.textContent = showName(name);
  setCssVariables(pill, { "--text-width": width.toFixed(2), "--rows": rows });
  pill.append(text);
  return pill;
}
