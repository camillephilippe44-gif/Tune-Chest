/** Page « Confidentialité » : ce que l'appli garde, qui le voit. Textes dans data/privacy.js. */
import { PRIVACY, PRIVACY_DATE, PRIVACY_EN } from "../../../data/privacy.js";
import { getLanguage } from "../../bridges/common.js";
import { provide } from "../../bridges/registry.js";
import { loadTemplates, openDialog } from "../../shared/dom.js";
import html from "./privacy.html";

const render = loadTemplates(html);

// Appelé par le menu ⚙ et par la fenêtre du compte (js/bridges/common.js).
provide({ openPrivacy });

function openPrivacy() {
  const isEnglish = getLanguage() === "en";
  const { refs } = render("privacy");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.date.textContent = new Date(PRIVACY_DATE).toLocaleDateString(isEnglish ? "en-GB" : "fr-FR", {
    dateStyle: "long",
  });
  refs.sections.append(...(isEnglish ? PRIVACY_EN : PRIVACY).map(createSection));
}

function createSection([title, body]) {
  const { content, refs } = render("privacy-section");
  refs.title.textContent = title;
  // Texte de l'appli, jamais celui d'un utilisateur : il contient sa mise en forme.
  refs.body.innerHTML = body;
  return content;
}
