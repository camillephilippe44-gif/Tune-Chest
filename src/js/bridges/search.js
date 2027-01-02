/** Bases de morceaux (The Session…), recherche, partitions. */
import { app } from "./registry.js";
import { readTunes } from "../core/tunes/read-tunes.js";
import { getOpenAccount } from "../services/account.js";
import { getFullName } from "./common.js";
export { splitWords } from "../core/tunes/titles.js";
export { fetchSharedCatalogues as fetchSharedCatalogs } from "../services/shared-catalogues.js";

/** Lit un texte ABC. Rend un morceau par partition valide (au moins X: et K:). */
export const parseAbc = (text) => readTunes(text, app.grids.readGridFromScore);
/** Rythmes proposés pour une partition vierge. */
export { createBlankAbc, listMeteredRhythms as listBlankRhythms } from "../shared/music/rhythms.js";
/** Hauteurs (numéros MIDI) des notes d'une partition. */
export const getPitches = (abc) => app.recognition.readMelody(abc).pitches;
/** Notes d'une partition, sans ce qui ne change pas la musique : pour comparer deux versions. */
export { normalizeAbc as fingerprintAbc } from "../shared/music/abc-text.js";
/** Mots d'une recherche, sans accents ni petits mots (« the », « of »…). */

/** Éditeur de partition, pour un morceau pas encore enregistré. */
export const openNewScoreEditor = ({ title, abc, onSave }) =>
  app.openScoreEditor(null, { title, abc, dk: "new", blank: true, onSave });
export const openNewGrid = (title) => app.grids.openNewGrid(title);

/** Morceaux des bases de recherche : voir js/features/databases/tunes.js. */
/** Réglages : bases de morceaux gardées sur l'appareil. */
export const openDatabases = () => app.databases.openWindow();
/** La fiche, avec devant une version qui a la durée la plus fréquente. */
export const putUsualFirst = (record) => app.databases.putUsualFirst(record);
export const loadTuneDatabases = () => app.databases.loadTunes();
/** Télécharge The Session ; `say(texte)` raconte l'avancement. Rend le nombre de morceaux. */
export const downloadTheSession = (say) => app.databases.updateTunes(say);
export const describeDownloadError = (error) => app.databases.describeDownloadError(error);
/** Date du dernier téléchargement, en millisecondes, ou rien. */
export const getTheSessionDate = () => app.databases.getTunesUpdate()?.t;
/** Propose de télécharger la base, si elle manque ou date trop (js/features/welcome/). */
export const offerTheSession = () => app.offerTheSession();
/** Tous les morceaux comparables à une mélodie : les bases et le catalogue. */
export const loadMelodyPool = () => app.recognition.loadTunePool();
/** Compare des hauteurs aux morceaux ; rend `[{ t: morceau, pct }]`, du plus au moins proche. */
export const compareMelody = (pitches, pool, rhythm, onProgress) =>
  app.recognition.findMelody(pitches, pool, { rhythm }, onProgress);
/** Morceau d'une fiche, rangé nulle part ; `null` s'il est illisible. */
export const readDatabaseTune = (record) => app.databases.readRecord(record);
/** Ajoute un morceau d'une base au catalogue. Rend le morceau, ou rien s'il est illisible. */
export const addDatabaseTune = (record, isToLearn) =>
  app.databases.addRecord(record, { isToLearn });

/** Recherche de l'onglet Ajouter ; `refs` et `getKind` : js/features/databases/search/panel.js. */
export const mountSearch = (refs, getKind) => app.databases.mountSearch(refs, getKind);
export const refreshSearch = () => app.databases.refreshSearch();
export const getSearchText = () => app.databases.getSearchText();
export const setSearchText = (text) => app.databases.setSearchText(text);
/**
 * Dessine des morceaux comme les résultats de l'onglet Ajouter, avec les mêmes boutons.
 * `listRecords()` rend les fiches ; elle est rappelée après chaque action.
 */
export const drawFoundTunes = (container, listRecords) =>
  app.databases.createTuneList(container, listRecords).draw();

/** Mêmes cartes, mais le bouton choisit : `onChoose` reçoit le morceau, sans toucher au catalogue. */
export const drawTuneChoice = (container, listRecords, onChoose) =>
  app.databases
    .createTuneList(container, listRecords, {
      isAdded: () => false,
      onAdd(record) {
        const own = record.tuneId != null && app.findTune(record.tuneId);
        const tune = own || readDatabaseTune(record);
        if (tune) onChoose(tune);
      },
    })
    .draw();

// Reconnaissance (js/features/recognition/)
/** On joue ou on importe un son ; `onChoose` reçoit le morceau choisi parmi ceux reconnus. */
export const chooseByEar = (onChoose) => app.recognition.chooseByEar(onChoose);
/** Écran « Écrire une partition » : on joue, l'appli écrit. */
export const startTranscription = () => app.goToTab("wri");

// Autres musiciens
export const isConnected = () => Boolean(getOpenAccount() && navigator.onLine);
/** Catalogues partagés : `[{ user_id, pseudo, data }]`. */
export const getMusicianLabel = (userId, pseudo) => getFullName(userId) || pseudo || "?";

/** Fenêtre « Nouveau morceau », déjà remplie ; `onSaved` reçoit le morceau une fois écrit. */
export const writeNewTune = (start, onSaved) => app.writeNewTune(start, onSaved);
