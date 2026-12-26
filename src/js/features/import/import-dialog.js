/** Fenêtre d'import : brouillon ou non, répertoires, et un choix pour chaque morceau déjà présent. */
import { loadTemplates, openDialog } from "../../shared/dom.js";
import { createRepertoireButtons, isKnownRepertoire } from "../../shared/repertoires.js";
import { createConflictRow, setAllChoices } from "./conflict-row.js";
import html from "./import.html";
import { fillNewTunes } from "./new-tunes.js";
import { ADD_VERSION, KEEP, REPLACE } from "./tunes.js";

const render = loadTemplates(html);
/** Derniers choix, proposés d'avance : on importe souvent plusieurs suites de suite. */
const last = { isDraft: false, contexts: [] };

/**
 * Rend `{ choices, learning, isDraft, contexts }`, ou `null` si la personne annule.
 * `choices` : `{ position du morceau reçu: choix }` ; `learning` : voir new-tunes.js.
 */
export function askImport(received, conflicts, newTunes) {
  return new Promise((resolve) => {
    const { dialog, ...refs } = render("dialog").refs;
    let answer = null;
    const close = openDialog(dialog, () => resolve(answer));
    refs.title.textContent = describeContent(received);
    const options = received.from ? fillOptions(refs) : removeOptions(refs);
    const rows = conflicts.map((conflict) => createConflictRow(render, conflict, received.from));
    const readLearning = fillNewTunes(refs, render, received.from ? newTunes : []);
    fillConflicts(refs, rows);
    refs.cancel.addEventListener("click", close);
    refs.confirm.addEventListener("click", () => {
      const choices = Object.fromEntries(rows.map(({ index, select }) => [index, select.value]));
      answer = { choices, learning: readLearning(), ...options };
      close();
    });
  });
}

function describeContent({ tunes, sets }) {
  if (sets?.length === 1) return `📥 Importer la suite « ${sets[0].name} »`;
  if (sets?.length) return `📥 Importer ${sets.length} suites`;
  if (tunes.length === 1) return `📥 Importer « ${tunes[0].title} »`;
  return `📥 Importer ${tunes.length} morceaux`;
}

/** L'objet rendu suit les choix de la fenêtre. */
function fillOptions({ ready, draft, draftHint, contexts }) {
  last.contexts = last.contexts.filter(isKnownRepertoire);
  const setDraft = (isDraft) => {
    last.isDraft = isDraft;
    ready.classList.toggle("p", !isDraft);
    draft.classList.toggle("p", isDraft);
    draftHint.hidden = !isDraft;
  };
  const drawContexts = () => {
    const buttons = createRepertoireButtons(last.contexts, (chosen) => {
      last.contexts = chosen;
      drawContexts();
    });
    contexts.replaceChildren(...buttons);
  };
  ready.addEventListener("click", () => setDraft(false));
  draft.addEventListener("click", () => setDraft(true));
  setDraft(last.isDraft);
  drawContexts();
  return last;
}

function removeOptions({ options }) {
  options.remove();
  return { isDraft: false, contexts: [] };
}

function fillConflicts({ conflictPart, conflicts, all, ...refs }, rows) {
  if (!rows.length) {
    conflictPart.remove();
    return;
  }
  conflicts.append(...rows.map(({ content }) => content));
  if (rows.length === 1) all.remove();
  refs.keepAll.addEventListener("click", () => setAllChoices(rows, KEEP));
  refs.replaceAll.addEventListener("click", () => setAllChoices(rows, REPLACE));
  refs.addAll.addEventListener("click", () => setAllChoices(rows, ADD_VERSION));
}
