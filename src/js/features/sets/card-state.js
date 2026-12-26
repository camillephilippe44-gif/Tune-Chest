/** Ce qui est déplié dans la liste des suites. Rien n'est enregistré : tout se replie au lancement. */
export const openSets = new Set();
export const openGroups = new Set();
/** Partitions affichées en entier : « numéro de la suite:place du morceau ». */
export const fullScores = new Set();
/** Suite dont on choisit les répertoires. */
export const contextPanel = { index: null };

/** Grand écran : une seule suite ouverte, dans la colonne de droite. */
export function openOnly(index) {
  openSets.clear();
  openSets.add(index);
}

export function toggle(set, value) {
  if (!set.delete(value)) set.add(value);
}

/** Les suites sont repérées par leur place : après une suppression, plus aucune n'est la bonne. */
export function foldAll() {
  openSets.clear();
  fullScores.clear();
  contextPanel.index = null;
}
