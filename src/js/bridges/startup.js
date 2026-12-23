/** Ce que le démarrage prépare dans les autres écrans. */
import { app } from "./registry.js";

/** Mesure de chaque grille (4/4, 6/8…), d'après le rythme du morceau. */
export const applyMeters = () => app.applyMeters();
export const showLanguage = () => app.showLanguage();

/** Rubriques dépliées des cartes de morceau : deux ensembles (`Set`) d'identifiants. */
export const getOpenSections = () => ({
  links: app.openLinkSections,
  versions: app.openVersionSections,
});
