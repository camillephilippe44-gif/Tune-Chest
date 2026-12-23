/** Pont vers l'ancien code : bases de morceaux (The Session…), recherche, partitions. */
/* global Databases, Recognition, Grids, openFix */
import { readTunes } from "../core/tunes/read-tunes.js";
import { getOpenAccount } from "../services/account.js";
import { getFullName } from "./legacy.js";
export { splitWords } from "../core/tunes/titles.js";
export { fetchSharedCatalogues as fetchSharedCatalogs } from "../services/shared-catalogues.js";

/** Lit un texte ABC. Rend un morceau par partition valide (au moins X: et K:). */
export const parseAbc = (text) => readTunes(text, Grids.readGridFromScore);
/** Rythmes proposés pour une partition vierge. */
export { createBlankAbc, listMeteredRhythms as listBlankRhythms } from "./music/rhythms.js";
/** Hauteurs (numéros MIDI) des notes d'une partition. */
export const getPitches = (abc) => Recognition.readMelody(abc).pitches;
/** Notes d'une partition, sans ce qui ne change pas la musique : pour comparer deux versions. */
export { normalizeAbc as fingerprintAbc } from "./music/abc-text.js";
/** Mots d'une recherche, sans accents ni petits mots (« the », « of »…). */

/** Éditeur de partition, pour un morceau pas encore enregistré. */
export const openNewScoreEditor = ({ title, abc, onSave }) =>
  openFix(null, { title, abc, dk: "new", blank: true, onSave });
export const openNewGrid = (title) => Grids.openNewGrid(title);

/** Morceaux des bases de recherche : voir js/features/databases/tunes.js. */
/** Réglages : bases de morceaux gardées sur l'appareil. */
export const openDatabases = () => Databases.openWindow();
export const loadTuneDatabases = () => Databases.loadTunes();
/** Télécharge The Session ; `say(texte)` raconte l'avancement. Rend le nombre de morceaux. */
export const downloadTheSession = (say) => Databases.updateTunes(say);
export const describeDownloadError = (error) => Databases.describeDownloadError(error);
/** Date du dernier téléchargement, en millisecondes, ou rien. */
export const getTheSessionDate = () => Databases.getTunesUpdate()?.t;
/** Propose de télécharger la base, si elle manque ou date trop (js/features/welcome/). */
export const offerTheSession = () => window.offerTheSession();
/** Tous les morceaux comparables à une mélodie : les bases et le catalogue. */
export const loadMelodyPool = () => Recognition.loadTunePool();
/** Compare des hauteurs aux morceaux ; rend `[{ t: morceau, pct }]`, du plus au moins proche. */
export const compareMelody = (pitches, pool, rhythm, onProgress) =>
  Recognition.findMelody(pitches, pool, { rhythm }, onProgress);
/** Ajoute un morceau d'une base au catalogue. Rend le morceau, ou rien s'il est illisible. */
export const addDatabaseTune = (record, isToLearn) => Databases.addRecord(record, isToLearn);

/** Recherche de l'onglet Ajouter ; `refs` et `getKind` : js/features/databases/search/panel.js. */
export const mountSearch = (refs, getKind) => Databases.mountSearch(refs, getKind);
export const refreshSearch = () => Databases.refreshSearch();
export const getSearchText = () => Databases.getSearchText();
export const setSearchText = (text) => Databases.setSearchText(text);
/**
 * Dessine des morceaux comme les résultats de l'onglet Ajouter, avec les mêmes boutons.
 * `listRecords()` rend les fiches ; elle est rappelée après chaque action.
 */
export const drawFoundTunes = (container, listRecords) =>
  Databases.createTuneList(container, listRecords).draw();

// Reconnaissance (js/features/recognition/)
export const startTranscription = () => Recognition.startTranscription();
export const stopTranscription = () => Recognition.stopTranscription();

// Autres musiciens
export const isConnected = () => Boolean(getOpenAccount() && navigator.onLine);
/** Catalogues partagés : `[{ user_id, pseudo, data }]`. */
export const getMusicianLabel = (userId, pseudo) => getFullName(userId) || pseudo || "?";
