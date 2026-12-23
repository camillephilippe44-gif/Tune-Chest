/** Pont vers l'ancien code : ce dont les sessions et les concerts ont besoin. */
/* global Databases, musImport, musMine */

/** Sessions recensées par thesession.org, telles que le site les publie. */
export const fetchTheSessionPlaces = () => Databases.downloadJson("sessions.json");

// Morceaux d'un autre musicien (js/features/musicians/)
/** Ouvre la fenêtre d'import ; `from` : de qui viennent les morceaux. */
export const importTunes = (tunes, sets, from) => musImport(tunes, sets, from);
/** Mes morceaux, rangés par titre simplifié. */
export const indexOwnTunes = () => musMine();
