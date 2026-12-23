/**
 * Contenu échangé avec le serveur : `{ v, profiles: [{ id, name, photo }], data: { id: catalogue } }`.
 * Un profil qui a son propre compte y est toujours rangé sous le nom « main ».
 */
import { isObject, mergeChanges } from "../../shared/merge.js";
import { copyData } from "../../shared/lists.js";

const MAIN = "main";
const describeProfile = ({ id, name, photo }) => ({ id, name, photo: photo || "" });

/** Compte de l'appareil : tous les profils qui n'ont pas le leur. */
export function packProfiles(profiles, getCatalogue) {
  return {
    v: 1,
    profiles: profiles.map(describeProfile),
    data: Object.fromEntries(profiles.map(({ id }) => [id, getCatalogue(id)])),
  };
}

/** Profil qui a son propre compte ; les autres profils de ce compte sont renvoyés inchangés. */
export function packOwnAccount(profile, catalogue, base) {
  const known = isObject(base?.data) ? base.data : null;
  const others = (Array.isArray(known?.profiles) ? known.profiles : []).filter(
    ({ id }) => id !== MAIN && id !== profile.id,
  );
  const data = { [MAIN]: catalogue };
  for (const { id } of others) {
    if (known.data?.[id]) data[id] = known.data[id];
  }
  return { v: 1, profiles: [{ ...describeProfile(profile), id: MAIN }, ...others], data };
}

/** Catalogue à prendre pour un profil qui a son propre compte. */
export function pickOwnCatalogue({ profiles, data }, profileId) {
  return data?.[MAIN] || data?.[profileId] || data?.[profiles[0]?.id];
}

/**
 * Anciennes versions : le catalogue d'un profil avec son propre compte était rangé sous
 * l'identifiant du profil. Il est réuni à « main ».
 */
export function moveToMain(version, profile) {
  const catalogue = version?.data?.data?.[profile.id];
  if (profile.id === MAIN || !catalogue) return version;
  const content = copyData(version.data);
  const { data } = content;
  data[MAIN] = data[MAIN] ? mergeChanges(undefined, data[MAIN], catalogue) : catalogue;
  delete data[profile.id];
  content.profiles = (content.profiles || []).filter(({ id }) => id !== profile.id);
  if (!content.profiles.some(({ id }) => id === MAIN)) {
    content.profiles.unshift({ id: MAIN, name: profile.name || "Moi", photo: "" });
  }
  return { ...version, data: content };
}

export const isValid = (content) =>
  isObject(content) &&
  Array.isArray(content.profiles) &&
  content.profiles.length > 0 &&
  isObject(content.data);
