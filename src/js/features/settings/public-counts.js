/** Combien de morceaux d'un catalogue les autres musiciens voient, et pourquoi pas les autres. */

import { listVisibleTunes } from "../../shared/visible-tunes.js";

const plural = (count, ending) => (count > 1 ? ending : "");

/** Textes à écrire l'un après l'autre : « · 12 morceaux visibles », « · non visibles : », « 1 brouillon »… */
export function describeTuneCounts(catalogue) {
  const visibleTunes = new Set(listVisibleTunes(catalogue));
  const visible = visibleTunes.size;
  const tunes = (catalogue.tunes || []).filter((tune) => !visibleTunes.has(tune));
  const drafts = tunes.filter(({ draft }) => draft).length;
  const toLearn = tunes.filter(({ learn }) => learn).length;
  const isOnlyPrivate = ({ priv, draft, learn }) => priv && !draft && !learn;
  const privates = tunes.filter(isOnlyPrivate).length;
  const hidden = [
    drafts && `${drafts} brouillon${plural(drafts, "s")}`,
    toLearn && `${toLearn} à apprendre`,
    privates && `${privates} privé${plural(privates, "s")}`,
  ].filter(Boolean);
  const shown = ` · ${visible} morceau${plural(visible, "x")} visible${plural(visible, "s")}`;
  if (!hidden.length) return [shown];
  return [shown, " · non visibles : ", ...hidden.flatMap((text) => [", ", text]).slice(1)];
}
