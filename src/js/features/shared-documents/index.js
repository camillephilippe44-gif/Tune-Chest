/** Travail à plusieurs : setlists, programmes de céilí, groupes et cours partagés entre musiciens. */
import { provide } from "../../bridges/registry.js";
import { onCatalogueSaved } from "../../services/catalogue.js";
import { getBands, getMyId, isSignedIn } from "../../bridges/common.js";
import { listShared } from "../../bridges/sharing.js";
import { copyTune } from "./content.js";
import { addProgram, joinSharing } from "./join.js";
import { describeInvitationKind } from "./kinds.js";
import { settleInvitations } from "./linked-programs.js";
import { openMembers } from "./members-dialog.js";
import { findInPools } from "./pool.js";
import { filterMusicians, splitQuery } from "./musician-search.js";
import {
  fetchInvitations,
  fetchMembers,
  inviteMember,
  removeMember,
  searchMusicians,
} from "./server.js";
import { createSharingBar } from "./sharing-bar.js";
import { startSharing } from "./start-sharing.js";
import { scheduleSharedSync, startSharedSync, syncAll } from "./sync.js";

onCatalogueSaved(scheduleSharedSync);

provide({
  // Autres écrans, par js/bridges/sharing.js, legacy-songs.js et legacy-catalog.js
  sharedDocuments: {
    copyTune,
    createSharingBar,
    findSet: (uid) => findInPools(listPoolOwners(), "s", uid),
    findSong: (id) => findInPools(listPoolOwners(), "c", id),
    findTune: (id) => findInPools(listPoolOwners(), "t", id),
    openMembers,
    fetchMembers: ({ sh: sharing }) => fetchMembers(sharing.id),
    invite: ({ sh: sharing }, userId) => inviteMember(sharing.id, userId),
    removeMember: ({ sh: sharing }, userId) => removeMember(sharing.id, userId),
    searchMusicians: findMusicians,
    startSharing,
    syncAll,
  },
  // Boîte de réception (js/features/inbox/)
  invitations: {
    describeKind: describeInvitationKind,
    join: joinSharing,
    list: listInvitations,
    refuse: ({ doc_id: id }) => removeMember(id, getMyId()),
  },
});

async function findMusicians(query) {
  const words = splitQuery(query);
  if (!words.length) return [];
  return filterMusicians(await searchMusicians(words[0]), words, [{ user_id: getMyId() }]);
}

/** Un groupe qui n'est que sur l'appareil peut aussi avoir des morceaux joints. */
const listPoolOwners = () => [...listShared(), ...getBands()];

/** Invitations pas encore acceptées ; vide sans compte ou sans connexion. */
async function listInvitations() {
  if (!isSignedIn()) return [];
  try {
    return await settleInvitations(await fetchInvitations(getMyId()), addProgram);
  } catch (error) {
    console.warn("Invitations non chargées", error);
    return [];
  }
}

startSharedSync();
