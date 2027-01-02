/**
 * Choisit, parmi les versions d'un morceau de The Session, la première qui a la durée la plus
 * fréquente : une partition incomplète n'est plus proposée d'office. Les autres restent à côté.
 */
import { findUsualLength } from "../../../core/tunes/usual-length.js";

const known = new WeakMap();

/** Durée la plus fréquente d'une fiche (voir ../tunes.js), calculée une fois ; `null` sans choix. */
export function getUsualLength(record) {
  if (!known.has(record)) known.set(record, measure(record));
  return known.get(record);
}

function measure({ abc, alts = [] }) {
  const own = alts.filter(({ from }) => !from);
  return own.length ? findUsualLength([abc, ...own.map((version) => version.abc)]) : null;
}

/** La fiche, avec cette version devant ; la même fiche si la première convient déjà. */
export function putUsualFirst(record) {
  const length = getUsualLength(record);
  if (!length?.index) return record;
  const { abc, key, alts } = record;
  const own = alts.filter(({ from }) => !from);
  const chosen = own[length.index - 1];
  const others = alts.filter((version) => version !== chosen);
  const result = { ...record, abc: chosen.abc, key: chosen.key, alts: [{ abc, key }, ...others] };
  known.set(result, { ...length, index: 0 });
  return result;
}

/** « 32 mes. · 2 parties », et combien de versions sont d'accord s'il y a un doute. */
export function describeLength({ bars, parts }) {
  return `${bars} mes. · ${parts} partie${parts > 1 ? "s" : ""}`;
}
export const describeAgreement = ({ bars, count, total }) =>
  count < total ? `${bars} mesures dans ${count} versions sur ${total}` : "";
