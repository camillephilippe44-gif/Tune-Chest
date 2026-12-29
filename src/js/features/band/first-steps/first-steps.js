/** Guide « Premiers pas », en haut de l'espace d'un nouveau groupe : quatre étapes à toucher. */
import { goToTab, saveData } from "../../../bridges/common.js";
import { getMembers } from "../members.js";
import { render } from "../templates.js";
import { AGENDA, INVITE, listSteps, REPERTOIRE, SETLISTS } from "./steps.js";

const TEXTS = {
  [INVITE]: ["Invite les musiciens", "Chacun voit et modifie la même chose que toi."],
  [REPERTOIRE]: ["Remplis le répertoire", "Suites, morceaux et chansons, avec leurs grilles."],
  [AGENDA]: ["Note une première date", "Répétition, concert, ou sondage pour en choisir une."],
  [SETLISTS]: ["Prépare une setlist", "L’ordre des titres, à lire en plein écran sur scène."],
};

/** Rend `null` s'il n'y a rien à montrer. `invite` : ouvre la gestion des membres. */
export function createFirstSteps(band, { invite, refresh }) {
  const steps = listSteps(band, getMembers(band).length);
  if (!steps.length) return null;
  const { content, refs } = render("first-steps");
  refs.hide.addEventListener("click", () => {
    delete band.gd;
    saveData();
    refresh();
  });
  refs.steps.append(...steps.map(createStep));
  return content;

  function createStep({ id, isDone }, index) {
    const { content: line, refs: row } = render("first-step");
    const [title, help] = TEXTS[id];
    row.title.textContent = title;
    if (isDone) row.help.remove();
    else row.help.textContent = help;
    row.mark.textContent = isDone ? "✓" : index + 1;
    row.step.classList.toggle("is-done", isDone);
    row.step.addEventListener("click", () => (id === INVITE ? invite() : goToTab(id)));
    return line;
  }
}
