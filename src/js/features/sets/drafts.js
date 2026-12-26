/** Suites en brouillon : à part de la liste, et vues de leur auteur seulement. */
import { getSets, saveData, toast } from "../../bridges/common.js";
import { foldAll } from "./card-state.js";
import { listTunes } from "./category.js";
import { filters } from "./filter-panel.js";
import { redrawScreen } from "./redraw.js";
import { publishTunes } from "./visibility.js";

export const areDraftsShown = () => filters.showsDrafts;
/** La suite fait partie de ce que l'onglet montre : les brouillons, ou les autres. */
export const isInView = ({ draft }) => Boolean(draft) === filters.showsDrafts;

export function showDrafts(areShown) {
  filters.showsDrafts = areShown;
}

export function fillDraftsButton(button) {
  const count = getSets().filter(({ draft }) => draft).length;
  if (!count && !filters.showsDrafts) {
    button.remove();
    return;
  }
  const hint = filters.showsDrafts ? "touche pour revenir à toutes les suites" : "suites à trier";
  button.textContent = `📝 Brouillons (${count}) · ${hint}`;
  button.classList.toggle("p", filters.showsDrafts);
  button.addEventListener("click", () => {
    showDrafts(!filters.showsDrafts);
    foldAll();
    redrawScreen();
  });
}

/** Met ces suites en brouillon, ou valide celles qui y sont. */
export function changeDrafts(sets, isDraft) {
  for (const set of sets) {
    if (isDraft) set.draft = 1;
    else validate(set);
  }
  // Après le dernier brouillon, l'écran revient à toutes les suites.
  if (!getSets().some(({ draft }) => draft)) showDrafts(false);
  foldAll();
  saveData();
  redrawScreen();
  const detail = sets.length > 1 ? `${sets.length} suites` : sets[0].name;
  toast(isDraft ? "📝 En brouillon" : "✅ Suite validée", detail);
}

/** Les morceaux arrivés en brouillon avec la suite sont validés avec elle. */
function validate(set) {
  delete set.draft;
  const tunes = listTunes(set.ids);
  for (const tune of tunes) if (tune.draft && set.from && tune.from === set.from) delete tune.draft;
  if (!set.priv) publishTunes(tunes);
}
