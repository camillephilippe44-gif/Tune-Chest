/** Après la connexion : proposer de charger la base de morceaux The Session. */
import {
  describeDownloadError,
  downloadTheSession,
  getTheSessionDate,
} from "../../bridges/search.js";
import { getLocale, goToTab, toast } from "../../bridges/common.js";
import { getCurrentApp, SESSION } from "../../shared/apps.js";
import { render } from "./templates.js";

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Dans ReelMate seulement : Band et Teach servent aux groupes et aux cours. */
export function offerTheSession() {
  if (getCurrentApp() !== SESSION) return;
  const date = getTheSessionDate();
  if (date && Date.now() - date < MAX_AGE_MS) return;
  if (!navigator.onLine || document.getElementById("tsofr")) return;

  const { refs } = render("the-session");
  refs.date.textContent = describeDate(date);
  refs.later.addEventListener("click", () => refs.dialog.remove());
  let isReady = false;
  refs.download.addEventListener("click", async () => {
    if (isReady) {
      refs.dialog.remove();
      goToTab("add");
      return;
    }
    isReady = await download(refs);
  });
  document.body.append(refs.dialog);
}

function describeDate(date) {
  if (!date) return "La base n’est pas encore chargée sur cet appareil.";
  const day = new Date(date).toLocaleDateString(getLocale());
  return `Ta base date du ${day}.`;
}

/** Rend `true` si la base est chargée. On peut fermer la fenêtre sans arrêter le chargement. */
async function download({ download: button, later, progress }) {
  button.disabled = true;
  button.textContent = "Chargement…";
  later.textContent = "Continuer en arrière-plan";
  try {
    const count = await downloadTheSession((text) => {
      progress.textContent = text;
    });
    progress.textContent = `✔ ${count} morceaux chargés.`;
    toast("Catalogue The Session à jour", `${count} morceaux`);
    button.textContent = "🔍 Chercher un morceau";
    later.textContent = "Fermer";
    return true;
  } catch (error) {
    const reason = describeDownloadError(error);
    progress.textContent = `Chargement impossible : ${reason}. Réessaie plus tard.`;
    button.textContent = "↻ Réessayer";
    later.textContent = "Plus tard";
    return false;
  } finally {
    button.disabled = false;
  }
}
