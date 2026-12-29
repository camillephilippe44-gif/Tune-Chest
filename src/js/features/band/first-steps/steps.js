/**
 * Étapes d'un groupe qui vient d'être créé. Calcul pur, testé par tests/unit/first-steps.test.mjs.
 *
 * `band.gd: 1` : guide à montrer. Il disparaît quand tout est fait, ou quand on le ferme. Les groupes
 * créés avant la 6.40 ne l'ont pas.
 */
export const INVITE = "invite";
export const REPERTOIRE = "bdr";
export const AGENDA = "bda";
export const SETLISTS = "bds";

const has = (...lists) => lists.some((list) => list?.length);

/** `memberCount` : membres du groupe, invitations comprises. Rien si le guide n'a plus à se montrer. */
export function listSteps(band, memberCount) {
  if (!band.gd) return [];
  const steps = [
    { id: INVITE, isDone: memberCount > 1 },
    { id: REPERTOIRE, isDone: has(band.zs, band.rt, band.songs) },
    { id: AGENDA, isDone: has(band.ev, band.polls) },
    { id: SETLISTS, isDone: has(band.sls) },
  ];
  return steps.every(({ isDone }) => isDone) ? [] : steps;
}
