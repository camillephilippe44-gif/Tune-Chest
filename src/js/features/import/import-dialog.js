/** Fenêtre d'import : où le ranger, répertoires, et un choix pour chaque morceau déjà présent. */
import { loadTemplates, openDialog } from "../../shared/dom.js";
import { createConflictRow, setAllChoices } from "./conflict-row.js";
import { fillDestination } from "./destination.js";
import html from "./import.html";
import { fillNewTunes } from "./new-tunes.js";
import { ADD_VERSION, KEEP, REPLACE } from "./tunes.js";

const render = loadTemplates(html);

/**
 * Rend `{ choices, learning, isDraft, isToLearn, contexts }`, ou `null` si la personne annule.
 * `choices` : `{ position du morceau reçu: choix }` ; `learning` : voir new-tunes.js.
 */
export function askImport(received, conflicts, newTunes) {
  return new Promise((resolve) => {
    const { dialog, ...refs } = render("dialog").refs;
    let answer = null;
    const close = openDialog(dialog, () => resolve(answer));
    refs.title.textContent = received.placedIn ? "⬇ Copier chez moi" : describeContent(received);
    const rows = conflicts.map((conflict) => createConflictRow(render, conflict, received.from));
    // Un morceau seul : « Où le ranger » suffit à dire s'il est à apprendre.
    const isSingleTune = received.tunes.length === 1 && !received.sets?.length;
    const asksPlace = received.from && !received.placedIn;
    const asksEach = asksPlace && !isSingleTune;
    const readLearning = fillNewTunes(refs, render, asksEach ? newTunes : []);
    const options = asksPlace
      ? fillDestination(refs, received, (isToLearn) => (refs.newPart.hidden = isToLearn))
      : removeOptions(refs);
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

function removeOptions({ options }) {
  options.remove();
  return { isDraft: false, isToLearn: false, contexts: [] };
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
