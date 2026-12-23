/** Pont vers l'ancien code : bases de morceaux (The Session…), recherche, partitions. */
/* global DBI:writable, PV:writable, RC, sq:writable, tab:writable, openTuneId:writable */
/* global catalogFilters, tsErr, dbMeta */
/* global RHY, parse, blankAbc, fileToAbc, abcSeq, matchAll, phOk, dbAll, tsUpdate,
   addFromDb, drawFlt, doSearch, resClick, openFix, Grids, find, show, navGo */

/** Lit un texte ABC. Rend un morceau par partition valide (au moins X: et K:). */
export const parseAbc = (text) => parse(text);
export const createBlankAbc = (title, rhythm, key) => blankAbc(title, rhythm, key);
/** Rythmes proposés pour une partition vierge. */
export const listBlankRhythms = () => Object.keys(RHY);
/** Texte ABC d'un fichier .abc ou MusicXML. */
export const readScoreFile = (file) => fileToAbc(file);
/** Hauteurs (numéros MIDI) des notes d'une partition. */
export const getPitches = (abc) => abcSeq(abc).p || [];
/** `true` si `tune` est un morceau sans partition que `other` peut compléter. */
export const canBeCompletedBy = (tune, other) => phOk(tune, other);

/** Éditeur de partition, pour un morceau pas encore enregistré. */
export const openNewScoreEditor = ({ title, abc, onSave }) =>
  openFix(null, { title, abc, dk: "new", blank: true, onSave });
export const openNewGrid = (title) => Grids.openNewGrid(title);

/** Morceaux des bases de recherche : `{ src, tid, title, abc, alts… }`. */
export const loadTuneDatabases = () => dbAll();
export async function downloadTheSession() {
  await tsUpdate(true);
  DBI = null;
}
/** Même chose, en écrivant l'avancement dans l'élément `#dbst`. Rend le nombre de morceaux. */
export const updateTheSession = () => tsUpdate(false);
export const describeDownloadError = (error) => tsErr(error);
/** Date du dernier téléchargement, en millisecondes, ou rien. */
export const getTheSessionDate = () => dbMeta()?.t;
/** Propose de télécharger la base, si elle manque ou date trop (js/features/welcome/). */
export const offerTheSession = () => window.offerTheSession();
/** Tous les morceaux comparables à une mélodie : les bases et le catalogue. */
export const loadMelodyPool = () => RC.pool();
/** Compare des hauteurs aux morceaux ; rend `[{ t: morceau, pct }]`, du plus au moins proche. */
export const compareMelody = (pitches, pool, rhythm, onProgress) =>
  matchAll(pitches, pool, { rh: rhythm }, onProgress);
/** Ajoute un morceau d'une base au catalogue. Rend le morceau, ou rien s'il est illisible. */
export const addDatabaseTune = (record, isToLearn) => addFromDb(record, isToLearn);

// Onglet Ajouter : la liste des résultats est encore dessinée par js/legacy/09-stylet-accords.js
export const getSearchText = () => sq;
export function setSearchText(text) {
  sq = text;
}
export const runSearch = () => doSearch();
export const drawSearchFilters = () => drawFlt();
/** Referme l'aperçu de partition ouvert dans la liste. */
export function closeSearchPreview() {
  PV = null;
}
export const handleResultClick = (event) => resClick(event, doSearch);
/** En revenant de l'écran Reconnaître, ses aperçus ne concernent plus cette liste. */
export function forgetRecognitionPreview() {
  if (!RC.pv) return;
  RC.pv = 0;
  PV = null;
}
export function startTranscription() {
  Object.assign(RC, { tx: true, notes: null, res: null });
  navGo("rec");
}
export function stopTranscription() {
  RC.tx = false;
}

/** Montre un morceau du catalogue, sa carte ouverte. */
export function showTuneInCatalogue(tuneId) {
  tab = find(tuneId)?.learn ? "learn" : "cat";
  openTuneId = String(tuneId);
  catalogFilters.q = "";
  show();
}
