/** Pont vers ce que le démarrage prépare dans les autres écrans. */
/* global LZ, VZ, gTsAll, menuMark */

/** Mesure de chaque grille (4/4, 6/8…), d'après le rythme du morceau. */
export const applyMeters = () => gTsAll();
export const showLanguage = () => menuMark();

/** Rubriques dépliées des cartes de morceau : deux ensembles (`Set`) d'identifiants. */
export const getOpenSections = () => ({ links: LZ, versions: VZ });
