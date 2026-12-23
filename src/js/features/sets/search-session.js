/** Recherche dans la base de The Session, pour ajouter à une suite un morceau qu'on n'a pas encore. */
import { getTunes, normalizeTitle, toast } from "../../shared/legacy.js";
import {
  addDatabaseTune,
  drawClickableScore,
  hasTuneDatabase,
  searchDatabase,
} from "../../shared/legacy-sets.js";
import { takeOpening } from "./abc-text.js";
import { getDraft, hasTune } from "./draft.js";
import { createFoundTune, createResultsTitle } from "./found-tune.js";
import { createMessage } from "./templates.js";

const MIN_LETTERS = 3;
const MAX_RESULTS = 10;
const NO_DATABASE =
  "🌐 Pour chercher aussi dans The Session, télécharge sa base depuis l’onglet" +
  " « Ajouter un morceau ».";
/** Résultats de la dernière recherche : `[{ record, state }]`. */
let results = [];

/** Vrai si la recherche a assez de lettres pour interroger les bases. */
export const isLongEnough = (text) => normalizeTitle(text).length >= MIN_LETTERS;
/** Vrai tant que la personne n'a ni changé d'écran, ni tapé autre chose. */
export const isStillWanted = (container, text) =>
  container.isConnected && getDraft().search.text.trim() === text;

export async function drawSessionResults(container, onAdd) {
  const text = getDraft().search.text.trim();
  if (!isLongEnough(text)) {
    container.replaceChildren();
    return;
  }
  const hasDatabase = await hasTuneDatabase();
  if (!isStillWanted(container, text)) return;
  if (!hasDatabase) {
    const message = createMessage(NO_DATABASE);
    message.classList.add("results-message");
    container.replaceChildren(message);
    return;
  }
  const records = await searchNewTunes(text);
  if (!isStillWanted(container, text)) return;
  const states = new Map(results.map(({ record, state }) => [record, state]));
  results = records.map((record) => ({
    record,
    state: states.get(record) || { version: 0, isPreviewOpen: false },
  }));
  showResults(container, text, onAdd);
}

async function searchNewTunes(text) {
  const { rhythm, key } = getDraft().search;
  const hasRhythm = (record) =>
    !rhythm ||
    (record.rhythm || "") === rhythm ||
    (rhythm === "single reel" && record.rhythm === "reel");
  const known = new Set(
    getTunes()
      .filter(({ abc }) => abc)
      .map(({ title }) => normalizeTitle(title)),
  );
  const records = await searchDatabase(
    text,
    (record) => hasRhythm(record) && (!key || (record.key || "") === key),
  );
  return records.filter(({ title }) => !known.has(normalizeTitle(title))).slice(0, MAX_RESULTS);
}

function showResults(container, text, onAdd) {
  const redraw = () => showResults(container, text, onAdd);
  const shown = results.map((result) => createResult(result, { onAdd, redraw }));
  container.replaceChildren(
    createResultsTitle({
      label: "🌐 Dans The Session",
      count: results.length,
      hint: "pas encore dans tes morceaux",
    }),
    ...shown.map(({ card }) => card),
  );
  if (!results.length) {
    container.append(createMessage(`Rien de nouveau dans The Session pour « ${text} ».`));
  }
  for (const { drawScore } of shown) drawScore();
}

function createResult({ record, state }, { onAdd, redraw }) {
  const versions = [record, ...(record.alts || [])].map(({ abc, key }, index) => ({
    abc,
    key,
    label: `Version ${index + 1}`,
  }));
  const { abc, key } = versions[state.version];
  const { card, score } = createFoundTune({
    tune: { title: record.title, rhythm: record.rhythm, key: record.key },
    versions,
    state,
    getAbc: () => takeOpening(abc),
    onAdd: () => {
      state.isPreviewOpen = false;
      addToDraft({ ...record, abc, key: key || record.key });
      onAdd();
    },
    onChange: () => {
      for (const other of results) if (other.state !== state) other.state.isPreviewOpen = false;
      redraw();
    },
  });
  const drawScore = () => {
    if (score) drawClickableScore(score, abc);
  };
  return { card, drawScore };
}

function addToDraft(record) {
  const tune = addDatabaseTune(record);
  if (tune && !hasTune(tune.id)) getDraft().ids.push(tune.id);
  toast("＋ Ajouté à la suite", tune?.title || "");
}
