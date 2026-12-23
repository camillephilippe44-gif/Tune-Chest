/** Pont vers l'ancien code : bases de morceaux (The Session…), recherche, partitions. */
/* global DBI:writable, PV:writable, RES:writable, sq:writable, tab:writable, openTuneId:writable */
/* global catalogFilters, tsErr, dbMeta */
/* global RHY, parse, blankAbc, fileToAbc, Recognition, resExp, rCard, rPrev, setBpm, phOk, dbAll, tsUpdate,
   addFromDb, drawFlt, doSearch, resClick, openFix, Grids, find, show */

/** Lit un texte ABC. Rend un morceau par partition valide (au moins X: et K:). */
export const parseAbc = (text) => parse(text);
export const createBlankAbc = (title, rhythm, key) => blankAbc(title, rhythm, key);
/** Rythmes proposés pour une partition vierge. */
export const listBlankRhythms = () => Object.keys(RHY);
/** Texte ABC d'un fichier .abc ou MusicXML. */
export const readScoreFile = (file) => fileToAbc(file);
/** Hauteurs (numéros MIDI) des notes d'une partition. */
export const getPitches = (abc) => Recognition.readMelody(abc).pitches;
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
export const loadMelodyPool = () => Recognition.loadTunePool();
/** Compare des hauteurs aux morceaux ; rend `[{ t: morceau, pct }]`, du plus au moins proche. */
export const compareMelody = (pitches, pool, rhythm, onProgress) =>
  Recognition.findMelody(pitches, pool, { rhythm }, onProgress);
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
/** Referme aussi l'aperçu ouvert dans l'écran Reconnaître, qui utilise la même liste. */
export function forgetRecognitionPreview() {
  if (Recognition.takeOwnPreview()) closeSearchPreview();
}
export const startTranscription = () => Recognition.startTranscription();
export const stopTranscription = () => Recognition.stopTranscription();

/**
 * Dessine des morceaux comme les résultats de l'onglet Ajouter, avec les mêmes boutons.
 * `list()` rend les fiches ; elle est rappelée après chaque action.
 */
export function drawFoundTunes(container, list) {
  const draw = () => {
    RES = resExp(list());
    container.innerHTML = RES.map(rCard).join("");
    rPrev(RES);
  };
  container.onclick = (event) => resClick(event, draw);
  container.oninput = ({ target }) => {
    if (target.type === "range") setBpm(target.value);
  };
  closeSearchPreview();
  draw();
}

/** Montre un morceau du catalogue, sa carte ouverte. */
export function showTuneInCatalogue(tuneId) {
  tab = find(tuneId)?.learn ? "learn" : "cat";
  openTuneId = String(tuneId);
  catalogFilters.q = "";
  show();
}
