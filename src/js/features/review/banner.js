/** Bandeau « Séance du jour », en haut de l'onglet « À apprendre ». */
import { getScreenRoot, openTab, rememberPlace } from "../../bridges/common.js";
import { getTodayProgress } from "./session.js";
import { render } from "./templates.js";

export function showReviewBanner() {
  const { dueCount, doneCount } = getTodayProgress();
  if (!dueCount && !doneCount) return;
  const { content, refs } = render("banner");
  refs.status.textContent = dueCount
    ? `${dueCount} morceau${dueCount > 1 ? "x" : ""} à réviser`
    : "✔ terminée";
  refs.banner.addEventListener("click", () => {
    rememberPlace();
    openTab("rev");
  });
  getScreenRoot().prepend(content);
}
