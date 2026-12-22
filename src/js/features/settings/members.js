/** Fiche de la personne dans la liste des musiciens : prénom, nom, instruments, pseudo. */
import { requestServer } from "../../shared/legacy.js";
import {
  getAccount,
  rememberInstruments,
  rememberName,
  savePseudo,
} from "../../shared/legacy-account.js";

const TABLE = "/rest/v1/members";
const MAX_PSEUDO_LENGTH = 30;
const MAX_ATTEMPTS = 5;

export async function loadIdentity() {
  const filter = `user_id=eq.${getAccount().uid}`;
  const [member] = (await requestServer(`${TABLE}?select=prenom,nom,instr&${filter}`)) || [];
  return {
    firstName: member?.prenom || "",
    lastName: member?.nom || "",
    instruments: member?.instr || "",
  };
}

/** Rend le nom complet enregistré. */
export async function saveName(firstName, lastName) {
  await updateMember({ prenom: firstName || null, nom: lastName || null });
  const fullName = joinName(firstName, lastName);
  rememberName(getAccount().uid, fullName);
  return fullName;
}

export async function saveInstruments(instruments) {
  await updateMember({ instr: instruments || null });
  rememberInstruments(getAccount().uid, instruments);
}

const updateMember = (changes) =>
  requestServer(`${TABLE}?user_id=eq.${getAccount().uid}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(changes),
  });

/** Crée un pseudo à partir du nom : « Camille P », puis « Camille P 2 » s'il est déjà pris. */
export async function saveAutomaticPseudo(firstName, lastName) {
  const base = `${firstName} ${lastName}`.slice(0, MAX_PSEUDO_LENGTH).trim();
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const numbered = `${base.slice(0, MAX_PSEUDO_LENGTH - 3)} ${attempt}`;
    try {
      return await savePseudo(attempt === 1 ? base : numbered);
    } catch (error) {
      if (!/déjà pris/.test(error.message)) throw error;
    }
  }
  throw new Error("Ce pseudo est déjà pris : choisis-en un autre.");
}

export const joinName = (firstName, lastName) => [firstName, lastName].filter(Boolean).join(" ");
/** Retire les espaces en trop. */
export const cleanName = (text) => text.trim().replace(/\s+/g, " ");

/** « violon ;flûte » devient « violon, flûte ». */
export const cleanInstruments = (text) =>
  text
    .split(/[,;/]/)
    .map((name) => name.trim())
    .filter(Boolean)
    .join(", ");
