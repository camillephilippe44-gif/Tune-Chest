/** Recherche dans la base de The Session, pour ajouter à une suite un morceau qu'on n'a pas encore. */
import { getTunes, normalizeTitle } from "../../bridges/common.js";
import {
  addDatabaseTune,
  createDatabaseDownload,
  drawClickableScore,
  hasTuneDatabase,
  searchDatabase,
} from "../../bridges/sets.js";
import { isTuneOfRecord } from "../../shared/catalog-tunes.js";
import { takeOpening } from "./abc-text.js";
import { addTune, getDraft, hasTune } from "./draft.js";
import { createFoundTune, createResultsTitle } from "./found-tune.js";
import { createMessage } from "./templates.js";

const MIN_LETTERS = 3;
const MAX_RESULTS = 20;
/** Résultats de la dernière recherche : `[{ record, state }]`. */
let results = [];

/** Vrai si la recherche a assez de lettres pour interroger les bases. */
export const isLongEnough = (text) => normalizeTitle(text).length >= MIN_LETTERS;
/** Vrai tant que la personne n'a ni changé d'écran, ni tapé autre chose. */
export const isStillWanted = (container, text) =>
  container.isConnected && getDraft().search.text.trim() === text;

export async function drawSessionResults(container, onAdd) {
  const text = getDraft().search.text.trim();
  const { rhythm, key } = getDraft().search;
  if (!isLongEnough(text) && !rhythm && !key) {
    container.replaceChildren();
    return;
  }
  const hasDatabase = await hasTuneDatabase();
  if (!isStillWanted(container, text)) return;
  if (!hasDatabase) {
    container.replaceChildren(createDatabaseDownload(() => drawSessionResults(container, onAdd)));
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
  const records = await searchDatabase(text, {
    accepts: hasRhythm,
    isWantedKey: key ? (versionKey) => versionKey === key : null,
  });
  const tunes = getTunes().filter(({ abc }) => abc);
  const isKnown = (record) => tunes.some((tune) => isTuneOfRecord(tune, record));
  return records.filter((record) => !isKnown(record)).slice(0, MAX_RESULTS);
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
    const nothing = "Rien de nouveau dans The Session";
    container.append(createMessage(text ? `${nothing} pour « ${text} ».` : `${nothing}.`));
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
    tune: record,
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
  if (tune && !hasTune(tune.id)) addTune(tune.id);
}
