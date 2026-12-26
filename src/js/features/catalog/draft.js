/** Brouillon : morceau en cours d'écriture, visible de son auteur seulement. */
import {
  confirmAction,
  getTunes,
  refreshNavigation,
  saveData,
  toast,
} from "../../bridges/common.js";
import { editScore, linkGridToTune, writeScoreOnGrid } from "../../bridges/tune.js";
import { removeTune } from "./remove-tune.js";
import { redrawScreen } from "./redraw.js";
import { render } from "./templates.js";
import { getFilters, setOpenTuneId } from "./state.js";

/** Une grille notée d'abord (`gfirst`) attend sa partition ; sinon la partition est commencée. */
export function createDraftPanel(tune, card) {
  if (!tune.draft) return "";
  const { content, refs } = render("draft");
  const id = String(tune.id);
  if (tune.gfirst) {
    refs.continueScore.remove();
  } else {
    refs.gridHint.remove();
    refs.writeScore.remove();
    refs.linkGrid.remove();
    refs.validate.classList.add("p");
  }
  refs.writeScore.addEventListener("click", () => writeScoreOnGrid(id));
  refs.linkGrid.addEventListener("click", () => linkGridToTune(id));
  refs.continueScore.addEventListener("click", () => editScore(id, card));
  refs.validate.addEventListener("click", () => {
    delete tune.draft;
    saveData();
    leaveDraft();
    toast(
      "✅ Morceau validé",
      `${tune.title} est maintenant dans ${tune.learn ? "À apprendre" : "Mes morceaux"}`,
    );
  });
  refs.remove.addEventListener("click", async () => {
    const question = `Supprimer le brouillon « ${tune.title} » ? Il sera effacé définitivement.`;
    if (!(await confirmAction(question))) return;
    removeTune(id);
    leaveDraft();
    toast("🗑 Brouillon supprimé", tune.title);
  });
  return content;
}

/** Range un morceau du catalogue dans les brouillons, pour le finir plus tard. */
export function moveToDrafts(tune) {
  tune.draft = 1;
  saveData();
  setOpenTuneId(null);
  refreshNavigation();
  redrawScreen();
  toast("📝 En brouillon, à finir", `${tune.title} · Mes morceaux → Brouillons`);
}

/** Après le dernier brouillon, l'écran revient à tous les morceaux. */
function leaveDraft() {
  setOpenTuneId(null);
  if (!getTunes().some(({ draft }) => draft)) getFilters().dr = "";
  refreshNavigation();
  redrawScreen();
}
