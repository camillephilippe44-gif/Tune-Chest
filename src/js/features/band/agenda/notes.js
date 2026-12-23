/**
 * Notes d'une répétition : `{ w: travaillé, r: à revoir, it: { élément: "w" | "r" }, by, at }`.
 * Un élément : `s:` set, `c:` chanson ou `m:` morceau, suivi de son identifiant.
 */
import { getSetName } from "../repertoire/sets.js";

export const WORKED = "w";
export const TO_REVIEW = "r";

/** Tout ce que le groupe joue : `[{ key, label }]`. */
export const listPlayedItems = (band) => [
  ...band.zs.map((set) => ({ key: `s:${set.id}`, label: `🎤 ${getSetName(band, set)}` })),
  ...band.songs.map(({ id, title }) => ({ key: `c:${id}`, label: `🎵 ${title}` })),
  ...band.rt.map(({ id, title }) => ({ key: `m:${id}`, label: `🎶 ${title}` })),
];

/** Éléments et texte libre notés « travaillé » ou « à revoir », sur une ligne. */
export function describeNotes(band, notes, state) {
  const labels = new Map(listPlayedItems(band).map(({ key, label }) => [key, label]));
  const items = Object.entries(notes.it || {})
    .filter(([key, value]) => value === state && labels.has(key))
    .map(([key]) => labels.get(key));
  return [...items, notes[state] || ""].filter(Boolean).join(" · ");
}

/** Dernière répétition passée qui a des notes. */
export const findLatestNotes = (events, today) =>
  events.filter(({ nt, d }) => nt && d <= today).sort((a, b) => b.d.localeCompare(a.d))[0];
