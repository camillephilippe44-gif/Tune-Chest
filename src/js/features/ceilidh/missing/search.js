/** Cherche dans les bases l'air de chaque titre, l'un après l'autre : l'écran répond toujours. */
import { searchDatabase } from "../../../bridges/sets.js";
import { getSearchTitle, rankCandidates } from "../model/missing-tunes.js";
import { getAnswer } from "./answers.js";

const pause = () => new Promise((resolve) => setTimeout(resolve));

/** Rend `{ records, index }` ; `index` : l'air choisi la dernière fois, sinon le premier. */
export async function findCandidates(line) {
  const { query, pick } = getAnswer(line.id);
  const found = await searchDatabase(query || getSearchTitle(line.title));
  const records = rankCandidates(found, line);
  return { records, index: Math.max(0, records.map(({ k: key }) => key).indexOf(pick)) };
}

/** `onFound` reçoit la ligne et ses airs ; s'arrête dès que `isOpen()` est faux. */
export async function searchAll(lines, { isOpen, onFound }) {
  for (const line of lines) {
    await pause();
    if (!isOpen()) return;
    onFound(line, await findCandidates(line));
  }
}
