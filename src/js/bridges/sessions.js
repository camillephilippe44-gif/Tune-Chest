/** Ce dont les sessions et les concerts ont besoin. */
import { app } from "./registry.js";

/** Sessions recensées par thesession.org, telles que le site les publie. */
export const fetchTheSessionPlaces = () => app.databases.downloadJson("sessions.json");

// Morceaux d'un autre musicien (js/features/musicians/)
/** Ouvre la fenêtre d'import ; `from` : de qui viennent les morceaux. */
export const importTunes = (tunes, sets, from) => app.importMusicianTunes(tunes, sets, from);
/** Mes morceaux, rangés par titre simplifié. */
export const indexOwnTunes = () => app.indexOwnTunes();
