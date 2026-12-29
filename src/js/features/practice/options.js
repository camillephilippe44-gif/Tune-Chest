/** Bouton « Aa » : taille, même affichage pour les titres semblables, titres sus masqués. */
import { notify, saveData, toast } from "../../bridges/common.js";
import { copyShownParts, getMark, KNOWN } from "../../services/my-practice.js";
import { changeTextSize, hasLargeNotes, toggleLargeNotes } from "./settings.js";

const SONG = "c";
const isSong = ({ item }) => item.k === SONG;

/** `view` : `{ titles, getTitle(), redraw(), show(titres, clé) }`. */
export function mountOptions(refs, { titles, getTitle, redraw, show }) {
  const { options, toggleOptions, smaller, larger, largeNotes, sameParts, hideKnown } = refs;
  toggleOptions.addEventListener("click", () => {
    options.hidden = !options.hidden;
    toggleOptions.classList.toggle("on", !options.hidden);
    toggleOptions.ariaExpanded = String(!options.hidden);
  });
  const resize = (steps) => {
    changeTextSize(steps);
    redraw();
  };
  smaller.addEventListener("click", () => resize(-1));
  larger.addEventListener("click", () => resize(1));
  largeNotes.checked = hasLargeNotes();
  largeNotes.addEventListener("change", () => {
    toggleLargeNotes();
    redraw();
  });
  if (titles.length < 2) {
    refs.severalTitles.remove();
    return;
  }

  sameParts.addEventListener("click", () => {
    const current = getTitle();
    const similar = titles.filter((title) => isSong(title) === isSong(current));
    copyShownParts(
      current.key,
      similar.map(({ key }) => key),
    );
    saveData();
    redraw();
    toast(isSong(current) ? "Même affichage pour les chansons" : "Même affichage pour les suites");
  });
  hideKnown.addEventListener("change", () => {
    const left = titles.filter(({ key }) => getMark(key) !== KNOWN);
    if (hideKnown.checked && !left.length) {
      hideKnown.checked = false;
      notify("Tu sais déjà tous les titres 👏");
      return;
    }
    show(hideKnown.checked ? left : titles, getTitle()?.key);
  });
}
