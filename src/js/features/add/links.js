/** Liens thesession.org et Google Sheets dans un texte collé : calculs seulement. */

const TUNE_LINK = /thesession\.org\/tunes\/(\d+)(?:[^\s,;"]*?#setting(\d+))?/g;
const SHEET_LINK = /docs\.google\.com\/spreadsheets\/d\/([\w-]+)[^\s]*/;

/** Morceaux cités, une seule fois chacun : `{ tuneId, settingId }` (`settingId` : la version). */
export function parseTuneLinks(text) {
  const links = new Map();
  for (const [, tuneId, settingId] of text.matchAll(TUNE_LINK)) {
    if (!links.has(tuneId)) links.set(tuneId, settingId ? Number(settingId) : null);
  }
  return [...links].map(([tuneId, settingId]) => ({ tuneId, settingId }));
}

/** Adresse du tableau Google Sheets au format CSV, ou `null` s'il n'y a pas de tableau. */
export function getSheetCsvUrl(text) {
  const match = text.match(SHEET_LINK);
  if (!match) return null;
  const sheetId = match[0].match(/gid=(\d+)/)?.[1] || "0";
  return `https://docs.google.com/spreadsheets/d/${match[1]}/gviz/tq?tqx=out:csv&gid=${sheetId}`;
}
