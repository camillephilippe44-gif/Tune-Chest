/** Mes capos sur les morceaux d'un set : `tunes` = `[{ title, capo }]`. Calcul pur. */

/** Le capo de tous les morceaux, ou `null` s'ils n'ont pas le même. */
export function getCommonCapo(tunes) {
  const [first = 0, ...others] = tunes.map(({ capo }) => capo);
  return others.every((capo) => capo === first) ? first : null;
}

/** « Capo 2 », ou « Gullies Jig : capo 2 · Pond Street : capo 4 » ; rien sans capo. */
export function describeCapos(tunes) {
  const common = getCommonCapo(tunes);
  if (common !== null) return common ? `Capo ${common}` : "";
  return tunes
    .filter(({ capo }) => capo)
    .map(({ title, capo }) => `${title} : capo ${capo}`)
    .join(" · ");
}

/** Tonalité que je joue, et mon capo : « Dm · capo 2 ». */
export const describeKey = ({ key, capo }) =>
  [key, capo && `capo ${capo}`].filter(Boolean).join(" · ");
