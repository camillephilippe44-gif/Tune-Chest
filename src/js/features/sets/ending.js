/**
 * Fin d'un morceau dans une suite : dernière mesure réécrite pour enchaîner, et mesures ajoutées.
 * Elle est enregistrée dans la suite (`set.tr[morceau]`), sous la forme « mesure‖ajout | ajout ».
 * Dans `set.kb`, les morceaux marqués 1 : la personne a choisi d'enchaîner sur la dernière mesure d'origine.
 */
import { getMelody, listBars, splitLastBar, takeOpening } from "./abc-text.js";

const SEPARATOR = "‖";
const MAX_EXTRA_BARS = 4;
/** Mesures du début montrées avant la fin, dans l'aperçu. */
const OPENING_BARS = 3;
const BAR_LINES = /\s*(?::*\|+:*|\|\])\s*/;
const removeSpaces = (text) => text.replace(/\s+/g, "");
const closeScore = (abc, bars) => `${abc.replace(/\s*$/, "")}\n${bars} |]`;

/** `lastBar` : la mesure réécrite, vide si c'est celle du morceau. `extraBars` : liste de mesures. */
export function readEnding(set, tuneId) {
  const [lastBar = "", extra = ""] = String(set.tr?.[String(tuneId)] || "").split(SEPARATOR);
  return {
    lastBar: lastBar.trim(),
    extraBars: listBars(extra).map((bar) => bar.trim()),
    extra: extra.trim(),
  };
}

export function writeEnding(set, tuneId, { lastBar, extraBars }) {
  const key = String(tuneId);
  const text = lastBar + (extraBars.length ? SEPARATOR + extraBars.join(" | ") : "");
  setForTune(set, "tr", key, text);
  if (lastBar) setForTune(set, "kb", key, 0);
}
/** Une valeur vide, et une liste vide, ne sont pas gardées. */
function setForTune(set, field, key, value) {
  const { [key]: _previous, ...values } = set[field] || {};
  if (value) values[key] = value;
  if (Object.keys(values).length) set[field] = values;
  else delete set[field];
}

/** Choisit d'enchaîner sur la dernière mesure du morceau, sans la changer. */
export function keepLastBar(set, tuneId) {
  resetEnding(set, tuneId);
  setForTune(set, "kb", String(tuneId), 1);
}
export const isLastBarKept = (set, tuneId) => Boolean(set.kb?.[String(tuneId)]);

/** Oublie la fin réécrite, ou le choix de garder celle du morceau. */
export function resetEnding(set, tuneId) {
  writeEnding(set, tuneId, { lastBar: "", extraBars: [] });
  setForTune(set, "kb", String(tuneId), 0);
}
export const hasEnding = (set, tuneId) => Boolean(set.tr?.[String(tuneId)]);

/** Fins (`tr`) ou choix (`kb`) à garder quand les morceaux de la suite changent. */
export function keepForTunes(values, ids) {
  const kept = Object.entries(values || {}).filter(([key]) => ids.some((id) => String(id) === key));
  return kept.length ? Object.fromEntries(kept) : undefined;
}

/** Répète la dernière mesure jusqu'à en avoir `count` de plus, prêtes à être réécrites. */
export function setExtraBarCount(set, tune, count) {
  const last = splitLastBar(tune.abc);
  if (!last) return false;
  const { lastBar, extraBars } = readEnding(set, tune.id);
  const bars = [...extraBars, ...Array(count).fill(last.bar)].slice(0, count);
  writeEnding(set, tune.id, { lastBar, extraBars: bars });
  return true;
}

/** Enregistre ce qui a été écrit dans l'éditeur. Rend `false` si aucune mesure n'a de note. */
export function writeEditedEnding(set, tune, melody) {
  const originalBar = splitLastBar(tune.abc).bar;
  const [firstBar, ...others] = melody.split(BAR_LINES).filter((bar) => listBars(bar).length);
  if (!firstBar) return false;
  const isOriginal = removeSpaces(firstBar) === removeSpaces(originalBar);
  writeEnding(set, tune.id, {
    lastBar: isOriginal ? "" : firstBar,
    extraBars: others.slice(0, MAX_EXTRA_BARS),
  });
  return true;
}

/** Partition entière du morceau, avec la fin prévue dans la suite. */
export function applyEnding(set, tune) {
  const { lastBar, extra } = readEnding(set, tune.id);
  const score = (lastBar && splitLastBar(tune.abc)?.replaceWith(lastBar)) || tune.abc;
  return extra ? closeScore(score, extra) : score;
}

/**
 * Aperçu : les premières mesures, puis toujours la fin du morceau, réécrite ou non pour la suite.
 * Rend `{ abc, endingBarCount }` : le nombre de mesures de la fin, à montrer en bleu.
 */
export function getPreview(set, tune) {
  const { lastBar, extraBars } = readEnding(set, tune.id);
  const last = lastBar || splitLastBar(tune.abc)?.bar;
  const openingCount = Math.min(OPENING_BARS, listBars(getMelody(tune.abc)).length - 1);
  if (!last || openingCount < 1) return { abc: takeOpening(tune.abc), endingBarCount: 0 };
  const opening = takeOpening(tune.abc, openingCount).replace(/\|\]\s*$/, "||");
  const extra = extraBars.length ? ` |\n${extraBars.join(" | ")}` : "";
  return {
    abc: `${opening} ${last}${extra} |]`,
    endingBarCount: Math.max(1, listBars(last).length) + extraBars.length,
  };
}
