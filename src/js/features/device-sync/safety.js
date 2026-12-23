/** Garde-fous de la synchro : repère une perte de morceaux que la personne n'a pas demandée. */

/** On accepte sans rien dire trois disparitions, ou un cinquième du catalogue. */
const ACCEPTED_LOSS = 3;
const ACCEPTED_SHARE = 0.2;
/** En dessous de 10 morceaux, ou s'il en reste plus de la moitié, pas de question. */
const MIN_CATALOGUE = 10;
const LARGE_LOSS_SHARE = 0.5;

const listCatalogues = (content) => Object.values(content?.data || {});
const listTunes = (content) =>
  listCatalogues(content).flatMap((catalogue) => catalogue?.tunes || []);
export const countTunes = (content) => listTunes(content).length;

/** Morceaux de `reference` qui manquent dans `content`. */
export function countLost(content, reference) {
  const ids = new Set(listTunes(content).map(({ id }) => String(id)));
  const expected = new Set(listTunes(reference).map(({ id }) => String(id)));
  const lost = [...expected].filter((id) => !ids.has(id)).length;
  return { lost, total: expected.size };
}

/** `deletions` : nombre de morceaux supprimés par la personne depuis la dernière synchro. */
export function isSuspicious(content, reference, deletions) {
  const { lost, total } = countLost(content, reference);
  return lost > deletions + ACCEPTED_LOSS && lost > total * ACCEPTED_SHARE;
}

/** Il resterait moins de la moitié des morceaux. */
export const isLargeLoss = (countBefore, countAfter) =>
  countBefore >= MIN_CATALOGUE && countAfter < countBefore * LARGE_LOSS_SHARE;
