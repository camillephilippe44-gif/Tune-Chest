/** Fenêtre « Morceaux déjà présents » : un choix pour chaque morceau en conflit. */
import { addOptions, loadTemplates } from "../../shared/dom.js";
import html from "./import.html";
import { ADD_VERSION, KEEP, KEEP_BOTH, REPLACE } from "./tunes.js";

const render = loadTemplates(html);

/** Appelle `onConfirm` avec `{ position du morceau reçu: choix }` ; rien si la personne annule. */
export function askConflicts(conflicts, from, onConfirm) {
  const { content, refs } = render("dialog");
  const rows = conflicts.map((conflict) => createRow(conflict, from));
  refs.conflicts.append(...rows.map((row) => row.content));

  refs.replaceAll.addEventListener("click", () => {
    for (const { select } of rows) select.value = REPLACE;
  });
  refs.cancel.addEventListener("click", () => refs.dialog.remove());
  refs.confirm.addEventListener("click", () => {
    const choices = rows.map(({ index, select }) => [index, select.value]);
    refs.dialog.remove();
    onConfirm(Object.fromEntries(choices));
  });
  document.body.append(content);
}

function createRow(conflict, from) {
  const { content, refs } = render("conflict");
  refs.title.textContent = conflict.received.title;
  refs.description.textContent = describeConflict(conflict);
  addOptions(refs.choice, listChoices(conflict, from));
  return { content, index: conflict.index, select: refs.choice };
}

function describeConflict({ kind, mine, received }) {
  if (kind === "grid") {
    return "Même partition, mais la grille d’accords reçue est différente de la tienne.";
  }
  return `Tu as déjà ce morceau (${describeVersion(mine)}). Version reçue : ${describeVersion(received)}.`;
}

const describeVersion = ({ key, bars }) => (bars ? `${key}, ${bars} mes.` : key);

/** Le premier choix est celui proposé d'avance. */
function listChoices({ kind, received }, from) {
  if (kind === "grid") {
    return [
      { value: KEEP, label: "Garder mes grilles" },
      { value: ADD_VERSION, label: "Ajouter la reçue en alternative" },
      { value: REPLACE, label: "Remplacer par la grille reçue" },
    ];
  }
  const sender = from ? ` (de ${from})` : "";
  const addVersion = { value: ADD_VERSION, label: `Ajouter en version alternative${sender}` };
  return [
    ...(received.abc ? [addVersion] : []),
    { value: KEEP, label: "Garder ma version seulement" },
    { value: REPLACE, label: "Remplacer ma version par la reçue" },
    { value: KEEP_BOTH, label: "Garder les deux comme morceaux séparés" },
  ];
}
