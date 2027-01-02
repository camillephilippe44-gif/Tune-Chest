/**
 * Programmes à venir d'un groupe : ils se partagent avec lui, et une seule invitation suffit
 * (js/features/shared-documents/linked-programs.js). Seul leur créateur peut y inviter.
 */
import { getMyId, saveData } from "../../../bridges/common.js";
import {
  fetchMembers,
  hasJoined,
  inviteTo,
  removeFrom,
  startSharing,
  syncSharedDocuments,
} from "../../../bridges/sharing.js";
import { findRepertoireNamed } from "../model/group-repertoires.js";
import { getGroup, isInGroup } from "../model/groups.js";
import { isUpcoming } from "../model/past-programs.js";
import { listPrograms } from "../model/programs.js";

const getToday = () => new Date().toLocaleDateString("sv");

/** Ceux que je peux donner au groupe. */
export const listUpcoming = (groupName) =>
  listPrograms().filter(
    (program) =>
      isInGroup(program, groupName) && !hasJoined(program) && isUpcoming(program, getToday()),
  );

/** Partage ces programmes et les note dans le répertoire ; `false` sans compte. */
export async function linkPrograms(holder, programs) {
  for (const program of programs) {
    if (!program.sh && !(await startSharing(program))) return false;
  }
  if (!programs.length) return true;
  const ids = programs.map(({ sh: sharing }) => sharing.id);
  holder.progs = [...new Set([...(holder.progs || []), ...ids])];
  saveData();
  return true;
}

/** Il y est peut-être déjà, invité à part. */
async function inviteOnce(shared, userId) {
  try {
    await inviteTo(shared, userId);
  } catch (error) {
    if (!/duplicate|23505/.test(`${error.message}${error.code}`)) throw error;
  }
}

export async function inviteToPrograms(programs, userId) {
  for (const program of programs) await inviteOnce(program, userId);
}

export async function removeFromPrograms(groupName, userId) {
  for (const program of listUpcoming(groupName).filter(({ sh: sharing }) => sharing)) {
    await removeFrom(program, userId);
  }
}

/** Le répertoire partagé du groupe de ce programme, si c'est moi qui peux le lui donner. */
export function findSharedGroup(program) {
  const name = getGroup(program);
  const group = name && !program.sh && !hasJoined(program) && findRepertoireNamed(name);
  return group?.holder?.rep && group.holder.sh?.own ? group.holder : null;
}

/** Un programme de plus pour ceux qui sont déjà dans le groupe. Échoue sans connexion. */
export async function shareWithGroup(program, holder) {
  if (!(await linkPrograms(holder, [program]))) return false;
  // La liste d'abord : chez eux, le programme s'ajoute alors sans rien demander.
  await syncSharedDocuments();
  for (const { user_id: userId } of await fetchMembers(holder)) {
    if (userId !== getMyId()) await inviteOnce(program, userId);
  }
  return true;
}
