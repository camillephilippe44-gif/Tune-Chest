/** Band ou Teach, ouverte par quelqu'un qui n'y a pas encore accès : se connecter, ou le demander. */
import { goToTab, isSignedIn, openAccount, showScreen as show } from "../../bridges/common.js";
import { requestAccess } from "../../bridges/access.js";
import { areRolesLoaded, getRolesError, loadRoles } from "../../bridges/roles.js";
import {
  BAND,
  getAppName,
  getAppPath,
  getCurrentApp,
  SESSION,
  TEACHING,
} from "../../shared/apps.js";
import { hasAsked, rememberRequest } from "./request.js";
import { render } from "./templates.js";

const SUMMARIES = {
  [BAND]:
    "L’appli des groupes : agenda, répertoire, setlists, live et tâches, partagés entre musiciens.",
};
const TEACHING_SUMMARY =
  "L’appli des cours : une fiche par élève, les morceaux travaillés, les devoirs et les questions.";

let shownState = "";

export function showScreen() {
  shownState = readState();
  const app = getCurrentApp();
  const { content, refs } = render("access-screen");
  refs.name.textContent = getAppName();
  refs.summary.textContent = SUMMARIES[app] || TEACHING_SUMMARY;
  refs.other.href = getAppPath(SESSION);
  refs.state.append(createState());
  show(content);
}

/** Redessine seulement si la situation a changé : la navigation se rafraîchit souvent. */
export function refresh() {
  if (readState() !== shownState) showScreen();
}

function readState() {
  if (!isSignedIn()) return "signed-out";
  if (!areRolesLoaded()) return navigator.onLine && !getRolesError() ? "loading" : "offline";
  return hasAsked(getCurrentApp()) ? "asked" : "closed";
}

function createState() {
  const isTeaching = getCurrentApp() === TEACHING;
  const { content, refs } = render(
    shownState === "closed" && isTeaching ? "closed-teaching" : shownState,
  );
  refs.signIn?.addEventListener("click", openAccount);
  refs.retry?.addEventListener("click", loadRoles);
  refs.messages?.addEventListener("click", () => goToTab("inb"));
  refs.ask?.addEventListener("click", () => ask(refs));
  return content;
}

async function ask({ ask: button }) {
  button.disabled = true;
  button.textContent = "Envoi…";
  await requestAccess(getAppName());
  rememberRequest(getCurrentApp());
  refresh();
}
