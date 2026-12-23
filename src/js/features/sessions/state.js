/** Ce que montrent les écrans des sessions ; gardé tant que l'appli reste ouverte. */

export const SESSIONS = "ses";
export const CONCERTS = "evt";
export const MAP = "map";
export const WHOLE_YEAR = "all";

export const agenda = {
  /** Sessions et concerts du serveur, avec `memberCount` et `isMember` ; vide avant le chargement. */
  sessions: null,
  /** Session dont la page est ouverte. */
  session: null,
  view: SESSIONS,
  country: "",
  region: "",
  /** Nombre de jours à montrer, ou WHOLE_YEAR. */
  period: "7",
  onlyMine: false,
  /** Annonces en cours, par session ; vide pour les relire. */
  announcements: null,
  /** Points montrés sur la carte. */
  layers: { reelmate: true, concerts: true, theSession: true },
};

export const DEFAULT_COMMON_FILTERS = {
  query: "",
  rhythm: "",
  key: "",
  minPlayers: "2",
  shared: "",
  sortBy: "players",
  groupBy: "players",
  /** Parmi tous les inscrits, ou les présents à la prochaine session. */
  among: "members",
};

/** Morceaux en commun des inscrits d'une session. */
export const common = {
  session: null,
  /** Résultat de `mergeCatalogues` ; vide pour le relire. */
  repertoire: null,
  /** Inscrits, et identifiants des présents à la prochaine session (vide sans date). */
  members: [],
  presentIds: null,
  filters: { ...DEFAULT_COMMON_FILTERS },
  view: "tunes",
  openKey: null,
  toggledGroups: new Set(),
  /** Création d'une suite : morceaux touchés, dans l'ordre. */
  isComposing: false,
  chosen: new Set(),
};

/** Répertoire choisi par les administrateurs d'une session. */
export const official = { session: null, openTuneId: null, openGroups: new Set() };

export function openCommonTunes(session) {
  Object.assign(common, { session, repertoire: null, view: "tunes", openKey: null });
  common.isComposing = false;
  common.filters = { ...DEFAULT_COMMON_FILTERS };
  common.toggledGroups.clear();
  common.chosen.clear();
}
export function openOfficial(session) {
  Object.assign(official, { session, openTuneId: null });
  official.openGroups.clear();
}

/** Après une déconnexion, ou quand une session est supprimée. */
export function closeSessions() {
  agenda.session = null;
  common.session = null;
  common.repertoire = null;
  official.session = null;
}
export function forgetSessions() {
  closeSessions();
  agenda.sessions = null;
  agenda.announcements = null;
}
