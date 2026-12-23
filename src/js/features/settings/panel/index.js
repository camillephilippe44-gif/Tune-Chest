/**
 * Place le menu ⚙ dans la page. Chargé avant les autres écrans, qui y branchent leurs réglages.
 * À la fin de la page, le menu passe au-dessus de tous les écrans.
 */
import { loadTemplates } from "../../../shared/dom.js";
import accountAndDisplay from "./account-and-display.html";
import dataAndHelp from "./data-and-help.html";
import frame from "./panel.html";
import sound from "./sound.html";

const render = loadTemplates(frame + accountAndDisplay + sound + dataAndHelp);
const SECTIONS = ["account", "display", "grids", "sound", "recordings", "data"];

function createPanel() {
  const { content, refs } = render("settings-panel");
  const getSection = (name) => render(name).content;
  refs.sections.replaceWith(...SECTIONS.map(getSection), createAdminPlace(), getSection("help"));
  return content;
}

/** Le menu de l'administrateur s'y dessine (js/features/admin/). */
function createAdminPlace() {
  const place = document.createElement("div");
  place.id = "admbox";
  return place;
}

document.body.append(createPanel());
