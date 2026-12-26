/** Ce que montre l'onglet Musiciens ; gardé tant que l'appli reste ouverte. */

/** Liste des musiciens. */
export const listState = {
  /**
   * `{ user_id, pseudo, nt, ns, updated_at, corrected }` : `nt` et `ns` sont vides sans catalogue
   * visible ; `corrected` : nombre de partitions corrigées.
   */
  musicians: null,
  search: "",
  // Tous « all », mes amis « f », ou demandes reçues « req ».
  relation: "all",
  // Par pseudo si vide ; sinon par nom « n », prénom « p » ou instrument « i ».
  order: "",
};

/** Musicien dont on visite le catalogue. */
export const visit = {
  musician: null,
  // Vide avant le chargement ; puis { tunes, sets, songs, at, av }.
  catalogue: null,
  /** Date de publication du catalogue chargé. */
  updatedAt: undefined,
  /** `tunes`, `sets`, `grids` ou `songs`. */
  view: "tunes",
  openTuneId: null,
  openGroups: new Set(),
  /** Suites : nom et morceaux → `{ isOpen, fullScores }`. */
  sets: new Map(),
};

export function startVisit(musician) {
  visit.musician = musician;
  visit.catalogue = null;
  visit.view = "tunes";
  visit.openTuneId = null;
  visit.openGroups.clear();
  visit.sets.clear();
}
export function endVisit() {
  visit.musician = null;
  visit.catalogue = null;
}

/** Après une déconnexion : rien ne doit rester de ce que le compte pouvait voir. */
export function forgetEverything() {
  listState.musicians = null;
  endVisit();
}
