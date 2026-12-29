/** Morceau déjà présent : quoi faire de la version reçue, et les deux partitions à comparer. */
import { addOptions } from "../../shared/dom.js";
import { renderPlayableScore } from "../../bridges/tune.js";
import { ADD_VERSION, KEEP, KEEP_BOTH, REPLACE } from "./tunes.js";

export function createConflictRow(render, conflict, from) {
  const { content, refs } = render("conflict");
  const { index, kind, mine, received } = conflict;
  refs.title.textContent = received.title;
  refs.description.textContent = describeConflict(conflict);
  addOptions(refs.choice, listChoices(conflict, from));
  if (kind === "version" && mine.abc && received.abc) bindComparison(refs, mine, received);
  else refs.compare.remove();
  return { content, index, select: refs.choice };
}

/** Le même choix partout où il est possible. */
export function setAllChoices(rows, value) {
  for (const { select } of rows) {
    if ([...select.options].some((option) => option.value === value)) select.value = value;
  }
}

function describeConflict({ kind, mine, received }) {
  if (kind === "grid") {
    return "Même partition, mais la grille d’accords reçue est différente de la tienne.";
  }
  const versions = [mine, received].map(describeVersion);
  const text = `Tu as déjà ce morceau (${versions[0]}). Version reçue : ${versions[1]}.`;
  return text.replace(/\.\.$/, ".");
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

/** Les partitions ne se dessinent qu'une fois visibles : à la première ouverture. */
function bindComparison({ compare, scores, myScore, receivedScore }, mine, received) {
  let isDrawn = false;
  compare.addEventListener("click", () => {
    scores.hidden = !scores.hidden;
    compare.classList.toggle("p", !scores.hidden);
    if (isDrawn) return;
    isDrawn = true;
    drawScore(myScore, mine.abc);
    drawScore(receivedScore, received.abc);
  });
}

function drawScore(element, abc) {
  try {
    renderPlayableScore(element, abc);
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}
