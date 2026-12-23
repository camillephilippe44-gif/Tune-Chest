/** Petits outils sur les listes. (`at(-1)` n'existe pas sur les iPhone d'avant iOS 15.4.) */
export const last = (list) => list[list.length - 1];

/** Copie complète de données enregistrées (objets, listes, textes, nombres). */
export const copyData = (data) => JSON.parse(JSON.stringify(data));
