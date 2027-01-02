/**
 * Vérifie une fois les morceaux importés avant la 6.50 : mesures et parties d'après la durée la plus
 * fréquente de leurs versions. Attend que la base The Session soit sur l'appareil.
 */
import { getData, getTunes, normalizeTitle, saveData } from "../../../bridges/common.js";
import { listSessionRecordsByTitle, loadSessionTunes } from "../tunes.js";
import { getUsualLength } from "../versions/usual-version.js";
import { applyLength, compareLength, findOnlyRecord } from "./plan.js";
import { showLengthReport } from "./report.js";

/** Le catalogue en garde la trace, pour tous les appareils du compte. */
const DONE = "migLen";
const START_DELAY_MS = 4000;
/** Morceaux comparés d'affilée, pour que l'écran réponde toujours. */
const TUNES_AT_ONCE = 20;

export function scheduleLengthCheck() {
  if (!getData()[DONE]) setTimeout(checkOnce, START_DELAY_MS);
}

async function checkOnce() {
  const records = await loadSessionTunes();
  // Une base d'avant les versions ne permet pas de comparer.
  if (getData()[DONE] || ![...records.values()].some(({ alts }) => alts)) return;
  const report = await checkLengths(records);
  getData()[DONE] = 1;
  saveData();
  if (report.changed.length || report.doubtful.length) showLengthReport(report);
}

/** Rend `{ changed, doubtful }` : `[{ id, title, before, after }]`. */
async function checkLengths(records) {
  const ids = getTunes().map(({ id }) => id);
  const report = { changed: [], doubtful: [] };
  for (let start = 0; start < ids.length; start += TUNES_AT_ONCE) {
    const wanted = new Set(ids.slice(start, start + TUNES_AT_ONCE));
    // La synchro peut avoir remplacé les morceaux entre-temps.
    for (const tune of getTunes().filter(({ id }) => wanted.has(id))) check(tune, records, report);
    await new Promise((resolve) => setTimeout(resolve));
  }
  return report;
}

function check(tune, records, report) {
  const record = tune.tsid
    ? records.get(String(tune.tsid))
    : findOnlyRecord(tune, listSessionRecordsByTitle(normalizeTitle(tune.title)));
  if (!record?.alts) return;
  const scores = [record, ...record.alts].map(({ abc }) => abc);
  const result = compareLength(tune, scores, getUsualLength(record));
  if (!result) return;
  const { bars, parts } = tune;
  const line = { id: tune.id, title: tune.title, before: { bars, parts }, after: result };
  if (result.isSure) applyLength(tune, result);
  (result.isSure ? report.changed : report.doubtful).push(line);
}
