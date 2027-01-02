/** Comptes des musiciens d'un groupe de Céilí : les membres de son partage, et les invitations. */
import { getMusicianFirstName, loadNamesOf } from "../../../bridges/band-names.js";
import { getMyId, saveData } from "../../../bridges/common.js";
import { getInstruments } from "../../../bridges/musicians.js";
import {
  fetchMembers,
  getMyPseudo,
  inviteTo,
  startSharing,
  syncSharedDocuments,
} from "../../../bridges/sharing.js";
import { createRepertoire, findRepertoire } from "../model/group-repertoires.js";
import { findAccount, readMusicians, writeMusician } from "../model/musicians.js";
import { inviteToPrograms, linkPrograms, listUpcoming } from "./group-programs.js";

const describe = ({ user_id: userId, pseudo, role, status }) => ({
  userId,
  pseudo,
  role,
  status,
  firstName: getMusicianFirstName(pseudo),
});

/** Celui qui n'a jamais rejoint un partage est au moins dans le groupe qu'il a créé. */
export function listKnownAccounts() {
  const [userId, pseudo] = [getMyId(), getMyPseudo()];
  return userId && pseudo ? [describe({ user_id: userId, pseudo })] : [];
}

/** Échoue sans connexion. */
export async function loadAccounts({ holder }) {
  if (!holder?.sh) {
    await loadNamesOf([getMyId()].filter(Boolean));
    return listKnownAccounts();
  }
  const members = await fetchMembers(holder);
  await loadNamesOf(members.map(({ user_id: userId }) => userId));
  return members.map(describe);
}

/** Le répertoire du groupe, créé au besoin : c'est lui qui garde les musiciens. */
export const ensureRepertoire = ({ name }) => findRepertoire(createRepertoire(name));

export function saveMusician(repertoire, entry, changes) {
  const { holder } = ensureRepertoire(repertoire);
  holder.mus = writeMusician(readMusicians({ name: repertoire.name, holder }), entry, changes);
  saveData();
}

/** Ajouté sans compte : il est noté, sans rien recevoir. */
export const addName = (repertoire, name) =>
  saveMusician(repertoire, { account: null }, { id: name });

/**
 * Invite un musicien dans le répertoire du groupe et ses programmes à venir, partagés au besoin.
 * Rend `false` si je n'ai pas encore de compte ; échoue sans connexion, ou s'il est déjà invité.
 */
export async function inviteMusician(repertoire, { user_id: userId, pseudo, prenom }) {
  const { holder } = ensureRepertoire(repertoire);
  const programs = listUpcoming(repertoire.name);
  if (!(await linkPrograms(holder, programs))) return false;
  if (!holder.sh && !(await startSharing(holder))) return false;
  await syncSharedDocuments();
  await inviteTo(holder, userId);
  await inviteToPrograms(programs, userId);
  await loadNamesOf([userId]);
  const account = { userId, pseudo, firstName: prenom || getMusicianFirstName(pseudo) };
  const musician = findAccount(readMusicians({ name: repertoire.name, holder }), account);
  const instruments = musician?.ins || getInstruments(userId).join(", ").toLowerCase();
  saveMusician(repertoire, { musician, account }, { ins: instruments });
  return true;
}
