/** Catalogue du profil ouvert : lecture au lancement, enregistrement à chaque changement. */
import { KEY, STORAGE } from "../core/storage.js";
import { getCurrentProfileId, OPENED_PROFILE } from "./profiles.js";
import { upgradeCatalogue } from "./upgrade-catalogue.js";

const STORAGE_KEY = STORAGE.catalogueOf(OPENED_PROFILE);
/** Le temps que l'appli s'ouvre. */
const UPGRADE_SAVE_DELAY_MS = 1500;
/** Les identifiants plus grands que cela sont des dates de création, en millisecondes. */
const FIRST_DATE_ID = 1.5e12;

const catalogue = loadCatalogue();
const upgrade = upgradeCatalogue(catalogue);
if (upgrade.mustSave) setTimeout(saveCatalogue, UPGRADE_SAVE_DELAY_MS);

const saveListeners = [];
const failureListeners = [];

function loadCatalogue() {
  const stored = readCatalogue(STORAGE_KEY);
  return { ...stored, tunes: stored.tunes || [], sets: stored.sets || [] };
}

function readCatalogue(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || { tunes: [], sets: [] };
  } catch {
    return { tunes: [], sets: [] };
  }
}

/** Tout le catalogue du profil, tel qu'il est enregistré et synchronisé. */
export const getCatalogue = () => catalogue;
/** Reels de 16 mesures renommés « single reel » au lancement, pour l'annoncer une fois. */
export const countRenamedReels = () => upgrade.renamedReels;
/** Morceaux privés rendus visibles avec leur suite au lancement, pour l'annoncer une fois. */
export const countPublishedTunes = () => upgrade.publishedTunes;
export const getCatalogueKey = () => STORAGE_KEY;
export const getProfileCatalogue = (id) =>
  id === getCurrentProfileId() ? catalogue : readCatalogue(STORAGE.catalogueOf(id));

/** `listener()` est appelée après chaque enregistrement : sauvegarde en ligne, synchro… */
export const onCatalogueSaved = (listener) => saveListeners.push(listener);
/** `listener(erreur)` : l'appareil a refusé d'enregistrer. */
export const onSaveFailed = (listener) => failureListeners.push(listener);

export function saveCatalogue() {
  for (const tune of catalogue.tunes) tune.added ||= guessCreationDate(tune);
  writeCatalogue(STORAGE_KEY, catalogue);
  for (const listener of saveListeners) {
    try {
      listener();
    } catch (error) {
      console.error("Après l'enregistrement", error);
    }
  }
}
const guessCreationDate = ({ id }) =>
  typeof id === "number" && id > FIRST_DATE_ID ? Math.floor(id) : Date.now();

/** Écrit le catalogue d'un profil, sans prévenir la synchro. */
export const storeCatalogue = (id, content) => writeCatalogue(STORAGE.catalogueOf(id), content);

function writeCatalogue(key, content) {
  try {
    localStorage.setItem(key, JSON.stringify(content));
  } catch (error) {
    for (const listener of failureListeners) listener(error);
  }
}

/** Remplace tout le contenu du catalogue ouvert, sans prévenir la synchro. */
export function replaceCatalogue(content) {
  for (const key of Object.keys(catalogue)) if (!(key in content)) delete catalogue[key];
  Object.assign(catalogue, JSON.parse(JSON.stringify(content)));
  storeCatalogue(getCurrentProfileId(), catalogue);
}

/** Lit une donnée gardée à part du catalogue, sur cet appareil. `null` si absente ou illisible. */
export function readStored(name) {
  try {
    return JSON.parse(localStorage.getItem(KEY + name));
  } catch {
    return null;
  }
}
export function writeStored(name, value) {
  try {
    localStorage.setItem(KEY + name, JSON.stringify(value));
  } catch (error) {
    console.warn("Stockage plein", error);
  }
}
