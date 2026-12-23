/** Travail à plusieurs : setlists, programmes de céilí, groupes et cours partagés entre musiciens. */
import { onCatalogueSaved } from "../../services/catalogue.js";
import { exposeToLegacy, getMyId, isSignedIn } from "../../shared/legacy.js";
import { listShared, listSharedSetlists } from "../../shared/legacy-sharing.js";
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

exposeToLegacy({
  // Autres écrans, par js/shared/legacy-sharing.js, legacy-songs.js et legacy-catalog.js
  SharedDocuments: {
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
  Invitations: {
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
