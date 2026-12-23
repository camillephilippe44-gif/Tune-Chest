/** Travail à plusieurs : setlists, programmes de céilí, groupes et cours partagés entre musiciens. */
import { provide } from "../../bridges/registry.js";
import { onCatalogueSaved } from "../../services/catalogue.js";
import { getMyId, isSignedIn } from "../../bridges/common.js";
import { listShared, listSharedSetlists } from "../../bridges/sharing.js";
import { copyTune } from "./content.js";
import { joinSharing } from "./join.js";
import { describeInvitationKind } from "./kinds.js";
import { openMembers } from "./members-dialog.js";
import { findInPools } from "./pool.js";
import { fetchInvitations, removeMember } from "./server.js";
import { createSharingBar } from "./sharing-bar.js";
import { startSharing } from "./start-sharing.js";
import { scheduleSharedSync, startSharedSync, syncAll } from "./sync.js";

onCatalogueSaved(scheduleSharedSync);

provide({
  // Autres écrans, par js/bridges/sharing.js, legacy-songs.js et legacy-catalog.js
  sharedDocuments: {
    copyTune,
    createSharingBar,
    findSet: (uid) => findInPools(listSharedSetlists(), "s", uid),
    findSong: (id) => findInPools(listSharedSetlists(), "c", id),
    findTune: (id) => findInPools(listShared(), "t", id),
    openMembers,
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

/** Invitations pas encore acceptées ; vide sans compte ou sans connexion. */
async function listInvitations() {
  if (!isSignedIn()) return [];
  try {
    return await fetchInvitations(getMyId());
  } catch (error) {
    console.warn("Invitations non chargées", error);
    return [];
  }
}

startSharedSync();
