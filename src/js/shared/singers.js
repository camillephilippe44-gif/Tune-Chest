/**
 * Qui chante une chanson du groupe : `song.lead` le chant principal, `song.bv` les chœurs. Chacun est
 * un texte de prénoms, « Cam, Rémi ». Calcul pur, testé par tests/unit/singers.test.mjs.
 */
export const LEAD = "lead";
export const BACKING = "bv";

const SEPARATORS = /\s*[,;&+/]\s*|\s+et\s+/;

export const readSingers = (text) =>
  String(text || "")
    .split(SEPARATORS)
    .map((name) => name.trim())
    .filter(Boolean);

/** Ajoute ou retire un prénom ; les autres gardent leur ordre. */
export function toggleSinger(text, name) {
  const names = readSingers(text);
  const others = names.filter((other) => other !== name);
  return (others.length < names.length ? others : [...names, name]).join(", ");
}

/** Prénoms à proposer : les musiciens, et ceux déjà notés sur les chansons du groupe. */
export const listSingers = (musicians, songs) => [
  ...new Set([
    ...musicians,
    ...songs.flatMap((song) => [...readSingers(song[LEAD]), ...readSingers(song[BACKING])]),
  ]),
];
