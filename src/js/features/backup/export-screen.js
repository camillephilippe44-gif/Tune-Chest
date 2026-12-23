/** Écran Exporter. */
import { loadTemplates } from "../../shared/dom.js";
import { drawExportCard, showScreen } from "../../bridges/common.js";
import html from "./backup.html";

const render = loadTemplates(html);

export function showExportScreen() {
  showScreen(render("export").content);
  drawExportCard();
}
