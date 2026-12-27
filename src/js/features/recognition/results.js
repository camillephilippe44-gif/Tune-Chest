/** Morceaux trouvés d'après un enregistrement. */
import { drawFoundTunes } from "../../bridges/search.js";
import { findTune, getTunes } from "../../bridges/common.js";
import { describeShift } from "./shift.js";
import { render } from "./templates.js";

/** Ressemblance à partir de laquelle un morceau est reconnu, puis fiable. */
const RECOGNIZED = 33;
const RELIABLE = 50;
const LOWEST_OTHER = 20;
const MAX_FOUND = 5;

const TRY_AGAIN =
  "Réessaie pendant 30 secondes du même morceau, à un tempo régulier, " +
  "le téléphone plus près de la mélodie.";

/** Rend `{ content, afterShown }` ; `afterShown()` finit le dessin, une fois à l'écran. */
export function createResults(analysis) {
  const { content, refs } = render("results");
  const results = selectResults(analysis);
  const { poolSize } = analysis;
  refs.summary.textContent = poolSize ? `comparé à ${poolSize} morceaux` : "";
  const list = createList(refs.card, results, analysis);
  return {
    content,
    afterShown() {
      if (list) drawFoundTunes(list, () => results.map(toRecord));
    },
  };
}

const isRecognized = ({ results: [first] }) => first?.pct >= RECOGNIZED;

function selectResults(analysis) {
  const isUnsure = !isRecognized(analysis);
  return analysis.results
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
    add("not-found").advice.textContent = TRY_AGAIN;
  } else if (results[0].pct < RELIABLE) {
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
