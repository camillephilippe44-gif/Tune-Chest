/** Source de la version affichée d'un morceau : la préférée, ou l'une des autres (`alts`). */
import { getTunes, saveData } from "../../../bridges/common.js";
import { getShownVersion } from "../../../bridges/tune.js";
import { cleanSource } from "../../../shared/version-source/version-source.js";

export function getShownHolder(tune) {
  const index = getShownVersion(String(tune.id));
  return (index && tune.alts?.[index - 1]) || tune;
}
export const getSource = (tune) => cleanSource(getShownHolder(tune).vs);

/** `source` est `undefined` pour la retirer. Un lien rejoint aussi ceux de « En ligne ». */
export function setSource(tune, holder, source) {
  if (source) holder.vs = source;
  else delete holder.vs;
  if (source?.u && !tune.links?.some(({ u }) => u === source.u)) {
    tune.links = [...(tune.links || []), { u: source.u, a: Date.now() }];
  }
  saveData();
}

/** Musiciens déjà cités comme source, ou dont on a importé un morceau. */
export function listKnownNames(kind) {
  const holders = getTunes().flatMap((tune) => [tune, ...(tune.alts || [])]);
  const names = holders.map(({ vs }) => (vs?.k === kind ? vs.w : "")).filter(Boolean);
  return [...new Set(names)].sort((a, b) => a.localeCompare(b));
}
