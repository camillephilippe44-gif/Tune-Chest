/**
 * Répertoire actuel, ou en réserve : ce que le groupe ne joue plus en ce moment, mais peut
 * reprendre. Un set ou une chanson en réserve porte `rsv: 1`.
 */
export const CURRENT = "now";
export const RESERVE = "rsv";
export const EVERYTHING = "all";

export const isInReserve = (item) => Boolean(item.rsv);

/** Un morceau est en réserve quand tous les sets où il est joué y sont. */
export function isTuneInReserve(band, { id }) {
  const sets = band.zs.filter(({ it }) => (it || []).some(({ tid }) => tid === id));
  return sets.length > 0 && sets.every(isInReserve);
}

/** `titles` : `[{ isInReserve }]`. */
export const keepPlace = (titles, place) =>
  place === EVERYTHING
    ? titles
    : titles.filter((title) => Boolean(title.isInReserve) === (place === RESERVE));

/** Liste « Joué en ce moment / En réserve » de la page d'un set ou d'une chanson. */
export function bindReserve(select, item, change) {
  select.value = isInReserve(item) ? RESERVE : "";
  select.addEventListener("change", () => change("rsv", select.value ? 1 : 0));
}
