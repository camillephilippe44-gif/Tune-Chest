/** Rubrique « Administration » des réglages, visible par l'administrateur seulement. */
import { isAdministrator } from "../../bridges/common.js";
import { drawVersionLink } from "./beta.js";
import { openDashboard } from "./dashboard.js";
import { openErrorsLog } from "./errors-log.js";
import { openModeration } from "./moderation.js";
import { render } from "./templates.js";

export function drawAdminMenu() {
  const container = document.getElementById("admbox");
  container.replaceChildren();
  if (isAdministrator()) {
    const { content, refs } = render("menu");
    refs.moderation.addEventListener("click", openModeration);
    refs.dashboard.addEventListener("click", openDashboard);
    refs.errors.addEventListener("click", openErrorsLog);
    container.append(content);
  }
  drawVersionLink();
}
