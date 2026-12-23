/** Combien de morceaux d'un catalogue les autres musiciens voient, et pourquoi pas les autres. */

const plural = (count, ending) => (count > 1 ? ending : "");

/** Textes à écrire l'un après l'autre : « · 12 morceaux visibles », « · non visibles : », « 1 brouillon »… */
export function describeTuneCounts(tunes) {
  const visible = tunes.filter(({ learn, priv, draft }) => !learn && !priv && !draft).length;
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
