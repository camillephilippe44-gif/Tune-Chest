/** Écrans Exporter et Répertoire de groupe : leur contenu est encore dessiné par l'ancien code. */
import { loadTemplates } from "../../shared/dom.js";
import { drawExportCard, drawSubscriptionCard, showScreen } from "../../shared/legacy.js";
import html from "./backup.html";

const render = loadTemplates(html);

export function showExportScreen() {
  showScreen(render("export").content);
  drawExportCard();
}

export function showSubscriptionScreen() {
  showScreen(render("subscription").content);
  drawSubscriptionCard();
}
