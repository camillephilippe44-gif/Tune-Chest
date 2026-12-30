/** Disques où un morceau est joué, prêtés à tous les écrans (js/features/databases/discs/). */
import { app } from "./registry.js";

/** Rubrique seule, pour un écran qui a déjà son bouton. */
export const createTuneDiscs = (tune) => app.databases.createTuneDiscs(tune);
/** Bouton « 💿 Discographie » qui déplie la rubrique. `onLeave` : fermer la fenêtre en partant. */
export const createTuneDiscsButton = (tune, options) =>
  app.databases.createTuneDiscsButton(tune, options);
/** `{ listTuneDiscs, searchDiscs, listDiscTracks, findDiscKey }` : voir discs/disc-finder.js. */
export const getDiscFinder = () => app.databases.discFinder;
/** Ouvre un disque ; « ‹ Retour » ramènera à l'onglet `origin`. */
export const openDisc = (artist, discKey, origin) =>
  app.databases.openDiscs({ artist, discKey, origin });
