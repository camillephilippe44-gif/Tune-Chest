/** Pont vers l'ancien code : profils de l'appareil (plusieurs répertoires) et leur stockage. */
/* global KEY, S, PR, PK, CK0, pkOf, rawS, savePR, pUid */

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
/** Identifiant du compte d'un profil, s'il est connecté. */
export const getProfileUserId = (profile) => pUid(profile);

/** Clés de stockage. Voir js/core/storage.js. */
export const STORAGE = {
  profiles: `${KEY}_pr`,
  previous: `${KEY}_prev`,
  language: `${KEY}_lang`,
  favorites: `${KEY}_fv`,
  hadAccount: `${KEY}_hadacc`,
  invitation: `${KEY}_inv`,
  currentCatalogue: PK,
  catalogueOf: (id) => pkOf(id),
  accountOf: (id) => `${CK0}_p_${id}`,
  syncOf: (id) => `${KEY}_syncbase_p_${id}`,
};
