/** Résultats de l'analyse : morceaux trouvés, puis partition écrite d'après les notes. */
import { drawFoundTunes } from "../../shared/legacy-search.js";
import { findTune, getTunes } from "../../shared/legacy.js";
import { FEWEST_NOTES } from "./analysis.js";
import { describeKey } from "./audio/key-estimate.js";
import { describeShift } from "./shift.js";
import { isInSession, recognition } from "./state.js";
import { render } from "./templates.js";
import { createTranscription } from "./transcription/card.js";

/** Ressemblance à partir de laquelle un morceau est reconnu, puis fiable. */
const RECOGNIZED = 33;
const RELIABLE = 50;
const LOWEST_OTHER = 20;
const MAX_FOUND = 5;
const MAX_BY_MELODY = 10;

const TRY_AGAIN_ALONE =
  "Réessaie plus près du téléphone, pendant 20 à 30 secondes du même morceau, " +
  "à un tempo régulier.";
const TRY_AGAIN_SESSION =
  "Réessaie plus près des mélodistes, pendant 30 à 40 secondes du même morceau.";

/** Rend `{ content, afterShown }` ; `afterShown()` finit le dessin, une fois à l'écran. */
export function createResults(analysis) {
  const { notes, isByMelody } = analysis;
  const hasNotes = notes.length >= FEWEST_NOTES;
  if (!hasNotes && isByMelody) {
    return { content: render("too-few-notes").content, afterShown() {} };
  }
  const { content, refs } = render("results");
  const results = selectResults(analysis);
  refs.summary.textContent = isByMelody ? describeNotes(analysis) : describePool(analysis);
  const list = createList(refs.card, results, analysis);
  const transcription = hasNotes ? createTranscription(notes) : null;
  if (transcription) content.append(transcription.content);

  return {
    content,
    afterShown() {
      if (list) drawFoundTunes(list, () => results.map(toRecord));
      if (recognition.isTranscribing) transcription?.open();
    },
  };
}

const isRecognized = ({ isByMelody, results: [first] }) => isByMelody || first?.pct >= RECOGNIZED;

function selectResults(analysis) {
  const { isByMelody, results } = analysis;
  if (isByMelody) return results.slice(0, MAX_BY_MELODY);
  const isUnsure = !isRecognized(analysis);
  return results
    .slice(0, MAX_FOUND)
    .filter(({ pct }, index) => isUnsure || index === 0 || pct >= LOWEST_OTHER);
}

/** Rend l'élément où dessiner les morceaux, ou rien s'il n'y en a pas. */
function createList(card, results, analysis) {
  const add = (name) => {
    const { content, refs } = render(name);
    card.append(content);
    return refs;
  };
  const wasRecognized = isRecognized(analysis);
  if (!wasRecognized) {
    add("not-found").advice.textContent = isInSession() ? TRY_AGAIN_SESSION : TRY_AGAIN_ALONE;
  } else if (!analysis.isByMelody && results[0].pct < RELIABLE) {
    add("not-sure");
  }
  if (!results.length) {
    add("nothing");
    return null;
  }
  if (!wasRecognized) return add("weak-results").list;
  const list = document.createElement("div");
  card.append(list);
  return list;
}

const describePool = ({ poolSize }) => (poolSize ? `comparé à ${poolSize} morceaux` : "");

function describeNotes({ poolSize, notes, keys }) {
  const end = notes[notes.length - 1];
  const speed = (notes.length / (end.t + end.d - notes[0].t)).toFixed(1);
  const [first, second] = keys.map(describeKey);
  const compared = poolSize ? `${describePool({ poolSize })} · ` : "";
  const key = `${first} (ou ${second})`;
  return `${compared}${notes.length} notes · tonalité probable : ${key} · ${speed} notes/s`;
}

/** Morceau trouvé, présenté comme un résultat de l'onglet Ajouter. */
function toRecord({ t: found, pct, shift }) {
  const { k, title, rhythm, key, abc, db, mine } = found;
  const tune = (mine && findTune(mine)) || findAddedTune(db);
  return {
    ...db,
    k,
    title,
    rhythm,
    key,
    abc,
    src: db?.src || "",
    tuneId: tune?.id,
    likeness: pct,
    remark: shift ? describeShift(key, shift) : "",
  };
}
/** Le morceau a pu être ajouté au catalogue depuis l'analyse. */
const findAddedTune = (record) =>
  record?.tid == null ? null : getTunes().find(({ tsid }) => String(tsid) === String(record.tid));
