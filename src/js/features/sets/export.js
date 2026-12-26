/** Contenu des fichiers exportés : sauvegarde JSON, partitions ABC ou liste lisible. */
import { findTune, getSets, getTunes } from "../../bridges/common.js";
import { getSetId, packCollections } from "../../bridges/sets.js";
import {
  countBars,
  getCategory,
  getCategoryLabel,
  listDistinctTunes,
  listTunes,
} from "./category.js";
import { packWholeTune } from "./tune-pack.js";

const WRITERS = { json: writeBackup, abc: writeScores, list: writeList };

/**
 * `scope` : `all` (catalogue), `sets` (toutes les suites) ou `some` (`selectedIndexes`).
 * Rend `{ text, tuneCount, setCount }` ; `text` est vide s'il n'y a rien à exporter.
 */
export function buildExport({ scope, format, selectedIndexes, correctsKeys }) {
  const isWhole = scope === "all";
  const sets =
    scope === "some" ? getSets().filter((_, index) => selectedIndexes.includes(index)) : getSets();
  if (scope === "some" && !sets.length) return { text: "", tuneCount: 0, setCount: 0 };
  const tunes = isWhole ? getTunes() : listDistinctTunes(sets);
  const text = WRITERS[format]({ tunes, sets, isWhole, correctsKeys });
  return { text, tuneCount: tunes.length, setCount: sets.length };
}

function writeBackup({ tunes, sets }) {
  return JSON.stringify({
    app: "tune-chest",
    v: 2,
    tunes: tunes.map(packWholeTune),
    sets: sets.map((set) => ({
      name: set.name,
      cat: getCategory(set),
      ids: set.ids.map(String),
      ctx: set.ctx || [],
      tr: set.tr || undefined,
      kb: set.kb || undefined,
      sp: set.sp || undefined,
      num: set.num || undefined,
      uid: getSetId(set),
    })),
    ...packCollections(),
  });
}

function writeScores({ tunes, sets, isWhole, correctsKeys }) {
  let number = 0;
  const writeAll = (list) =>
    list
      .filter(({ abc }) => abc)
      .map((tune) => {
        number++;
        const abc = tune.abc.replace(/^X:.*$/m, `X:${number}`);
        if (!correctsKeys || tune.key === "?") return abc;
        return abc.replace(/^K:.*$/m, `K:${tune.key.replace(" ", "")}`);
      })
      .join("\n\n");
  if (isWhole) return writeAll(tunes);
  return sets.map(({ name, ids }) => `% ${name}\n${writeAll(listTunes(ids))}`).join("\n\n");
}

function writeList({ tunes, sets, isWhole }) {
  const lines = sets.map((set) => {
    const titles = set.ids.map((id) => findTune(id)?.title || "?").join(" → ");
    const category = getCategoryLabel(getCategory(set));
    return `${set.name} (${category}, ${countBars(set.ids)} mesures)\n  ${titles}`;
  });
  if (!isWhole) return lines.join("\n");
  const sorted = [...tunes].sort((a, b) => a.title.localeCompare(b.title));
  const describe = ({ title, rhythm, key, bars }) =>
    `${title} (${rhythm}, ${key}${bars ? `, ${bars} mes.` : ""})`;
  return [...lines, "\n-- Morceaux --", ...sorted.map(describe)].join("\n");
}
