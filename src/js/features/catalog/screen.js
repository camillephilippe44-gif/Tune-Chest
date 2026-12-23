/** Écran Mes morceaux / À apprendre : recherche, filtres, brouillons et liste. */
import { getActiveTab, getTunes, showScreen } from "../../shared/legacy.js";
import { getFilters, setOpenTuneId } from "../../shared/legacy-catalog.js";
import { fillFilterPanel } from "./filter-panel.js";
import { drawList } from "./list.js";
import { fillSelectButton } from "./selection.js";
import { render } from "./templates.js";

export function drawCatalog() {
  const { content, refs } = render("screen");
  refs.search.value = getFilters().q;
  refs.search.addEventListener("input", () => {
    getFilters().q = refs.search.value;
    drawList();
  });
  fillFilterPanel(refs, { onChange: drawList, redraw: drawCatalog });
  fillDrafts(refs.drafts);
  fillSelectButton(refs.select);
  showScreen(content);
  drawList();
}

function fillDrafts(button) {
  const count = getTunes().filter(({ draft }) => draft).length;
  const areShown = getFilters().dr === "1";
  if (getActiveTab() !== "cat" || (!count && !areShown)) {
    button.remove();
    return;
  }
  const hint = areShown
    ? "touche pour revenir à tous les morceaux"
    : "morceaux en cours d’écriture";
  button.textContent = `📝 Brouillons (${count}) · ${hint}`;
  button.classList.toggle("p", areShown);
  button.addEventListener("click", () => {
    getFilters().dr = areShown ? "" : "1";
    setOpenTuneId(null);
    drawCatalog();
  });
}
