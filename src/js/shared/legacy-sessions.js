/** Pont vers l'ancien code : ce dont les sessions et les concerts ont besoin. */
/* global tsFetch, TSD, musImport, musMine */

/** Sessions recensées par thesession.org, telles que le site les publie. */
export async function fetchTheSessionPlaces() {
  const response = await tsFetch(`${TSD}sessions.json`, { cache: "force-cache" });
  return response.json();
}

// Morceaux d'un autre musicien (js/features/musicians/)
/** Ouvre la fenêtre d'import ; `from` : de qui viennent les morceaux. */
export const importTunes = (tunes, sets, from) => musImport(tunes, sets, from);
/** Mes morceaux, rangés par titre simplifié. */
export const indexOwnTunes = () => musMine();
