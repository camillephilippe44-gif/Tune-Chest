/** Pont vers l'ancien code : profils de l'appareil (plusieurs répertoires) et leur stockage. */
/* global S, PR, PK, pkOf, rawS, savePR, svFail */
import { copyData } from "./lists.js";

/** Profils `{ id, name, photo, acct }` ; `acct` : le profil a son propre compte. */
export const getProfiles = () => PR.list;
export const findProfile = (id) => PR.list.find((profile) => profile.id === id);
export const getCurrentProfileId = () => PR.cur;
export const getCurrentProfile = () => findProfile(PR.cur);
export const saveProfiles = () => savePR();
export function setProfiles(profiles) {
  PR.list = profiles;
}
/** L'appli ne montre l'autre profil qu'après un rechargement. */
export function selectProfile(id) {
  PR.cur = id;
  savePR();
}

/** Catalogue d'un profil : `{ tunes, sets… }`. */
export const getProfileCatalogue = (id) => (id === PR.cur ? S : rawS(id));

/** Écrit le catalogue d'un autre profil. */
export function storeCatalogue(id, catalogue) {
  try {
    localStorage.setItem(pkOf(id), JSON.stringify(catalogue));
  } catch (error) {
    svFail(error);
  }
}
/** Remplace le catalogue du profil utilisé, sans prévenir la synchro. */
export function replaceCatalogue(catalogue) {
  for (const key of Object.keys(S)) {
    if (!(key in catalogue)) delete S[key];
  }
  Object.assign(S, copyData(catalogue));
  storeCatalogue(PR.cur, S);
}

const KEY = "sessioncat";

/** Clés de stockage. Voir js/core/storage.js. */
export const STORAGE = {
  profiles: `${KEY}_pr`,
  previous: `${KEY}_prev`,
  language: `${KEY}_lang`,
  favorites: `${KEY}_fv`,
  hadAccount: `${KEY}_hadacc`,
  invitation: `${KEY}_inv`,
  get currentCatalogue() {
    return PK;
  },
  catalogueOf: (id) => pkOf(id),
  mainAccount: `${KEY}_cloud`,
  accountOf: (id) => `${KEY}_cloud_p_${id}`,
  sync: `${KEY}_syncbase`,
  /** Nombre de morceaux supprimés par la personne depuis la dernière synchro. */
  deletions: `${KEY}_deln`,
  syncOf: (id) => `${KEY}_syncbase_p_${id}`,
};
