/** L'appareil refuse d'enregistrer (place pleine, navigation privée…) : alerte, une fois par lancement. */
import { getOpenAccount } from "../../services/account.js";
import { onSaveFailed } from "../../services/catalogue.js";
import { logError } from "../../services/error-log.js";
import { loadTemplates } from "../../shared/dom.js";
import template from "./save-alert.html";

const WITH_ACCOUNT = "Elles sont quand même envoyées sur ton compte.";
const WITHOUT_ACCOUNT =
  "Crée un compte (⚙️ Réglages → Compte) ou fais une sauvegarde " +
  "(⚙️ Réglages → Données et partage → Sauvegardes) pour ne rien perdre.";

const render = loadTemplates(template);
let isShown = false;

onSaveFailed((error) => {
  const reason = `${error?.name || ""} ${error?.message || error}`.slice(0, 200);
  logError(`localStorage save: ${reason}`, "save");
  if (!isShown) showAlert();
  isShown = true;
});

function showAlert() {
  const { content, refs } = render("alert");
  refs.advice.textContent = getOpenAccount() ? WITH_ACCOUNT : WITHOUT_ACCOUNT;
  refs.close.addEventListener("click", () => refs.alert.remove());
  document.body.append(content);
}
