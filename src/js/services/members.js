/** Pseudo de la personne ; noms, photos et instruments des autres musiciens (table `members`). */
import { getOpenAccount } from "./account.js";
import { requestServer } from "./server.js";

const TABLE = "/rest/v1/members";
const MIN_LENGTH = 2;
const MAX_LENGTH = 30;

/** Pseudo connu : `{ uid, pseudo }`. */
let known = null;
export const getKnownPseudo = () => known?.pseudo;
export function forgetPseudo() {
  known = null;
}

/** Vide si pas encore choisi, `null` si on ne peut pas le savoir. */
export async function loadPseudo() {
  const uid = getOpenAccount()?.uid;
  if (!uid) return null;
  if (known?.uid === uid) return known.pseudo;
  try {
    const rows = await requestServer(`${TABLE}?select=pseudo&user_id=eq.${uid}`);
    known = { uid, pseudo: rows?.[0]?.pseudo || "" };
    return known.pseudo;
  } catch {
    return null;
  }
}

/** Enregistre le pseudo et le rend ; échoue s'il est pris ou trop court. */
export async function savePseudo(text) {
  const pseudo = String(text || "")
    .trim()
    .replace(/\s+/g, " ");
  if (pseudo.length < MIN_LENGTH || pseudo.length > MAX_LENGTH) {
    throw new Error("Le pseudo doit faire entre 2 et 30 caractères.");
  }
  const uid = getOpenAccount()?.uid;
  try {
    await requestServer(`${TABLE}?on_conflict=user_id`, {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ user_id: uid, pseudo }),
    });
  } catch (error) {
    if (error.code !== "23505" && !/duplicate|unique/i.test(error.message)) throw error;
    throw new Error("Ce pseudo est déjà pris : choisis-en un autre.");
  }
  known = { uid, pseudo };
  return pseudo;
}

// Autres musiciens
const photos = new Map();
/** `{ fullName, firstName, lastName }`. */
const names = new Map();
const instruments = new Map();
/** Un serveur pas encore à jour n'a pas la colonne des instruments. */
let hasInstruments = true;

export const getPhoto = (userId) => photos.get(userId) || "";
export const rememberPhoto = (userId, photo) => photos.set(userId, photo);
export const isNameLoaded = (userId) => names.has(userId);
export const getFullName = (userId) => names.get(userId)?.fullName || "";
export const getFirstName = (userId) => (names.get(userId)?.firstName || "").trim();
export const getLastName = (userId) => (names.get(userId)?.lastName || "").trim();
export const rememberName = (userId, fullName) =>
  names.set(userId, { ...names.get(userId), fullName });
export const getInstrumentsText = (userId) => instruments.get(userId) || "";
export const rememberInstruments = (userId, text) => instruments.set(userId, text);

/** Charge ce qui manque encore ; sans connexion, les noms restent inconnus. */
export async function loadMembers(userIds) {
  const missing = [...new Set(userIds)].filter((userId) => userId && !photos.has(userId));
  if (!missing.length) return;
  for (const userId of missing) photos.set(userId, "");
  try {
    for (const member of (await fetchMembers(missing)) || []) rememberMember(member);
  } catch (error) {
    console.warn("Noms des musiciens non chargés", error);
  }
}

export async function reloadMembers(userIds) {
  for (const userId of userIds) photos.delete(userId);
  await loadMembers(userIds);
}

async function fetchMembers(userIds) {
  const request = () => {
    const columns = `user_id,avatar,prenom,nom${hasInstruments ? ",instr" : ""}`;
    return requestServer(`${TABLE}?select=${columns}&user_id=in.(${userIds.join(",")})`);
  };
  try {
    return await request();
  } catch (error) {
    if (!hasInstruments || !/instr|column/i.test(String(error?.message || error))) throw error;
    hasInstruments = false;
    return request();
  }
}

function rememberMember({ user_id: userId, avatar, prenom, nom, instr }) {
  photos.set(userId, avatar || "");
  names.set(userId, {
    fullName: [prenom, nom].filter(Boolean).join(" "),
    firstName: prenom || "",
    lastName: nom || "",
  });
  if (instr) instruments.set(userId, instr);
}
