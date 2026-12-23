/** Pont vers l'ancien code : pseudo, travail à plusieurs (élèves, setlists partagées). */
/* global SharedDocuments, scoreFull, Share */
import { getKnownPseudo, loadPseudo } from "../services/members.js";
import { createRandomId } from "./ids.js";

export { getKnownPseudo as getMyPseudo };
import { scheduleBackup, scheduleSync } from "./legacy-account.js";
import { getCurrentProfileId, storeCatalogue } from "./legacy-profiles.js";
import { getData } from "./legacy.js";

/** Pseudo demandé au serveur si besoin ; vide sans compte ou sans connexion. */
export const fetchMyPseudo = async () => getKnownPseudo() || (await loadPseudo()) || "";

export const createId = () => createRandomId("b");
/** Copie d'un morceau à joindre à une fiche partagée. */
export const copyTuneForSharing = (tune) => SharedDocuments.copyTune(tune);
export const openFullScore = (tuneId) => scoreFull(tuneId);

/** Va chercher les changements des autres musiciens, s'il y a des fiches partagées. */
export const syncSharedDocuments = () => SharedDocuments.syncAll();
/** Partage une fiche ou une setlist. Rend `false` si la personne n'a pas de compte. */
export const startSharing = (shared) => SharedDocuments.startSharing(shared);
export const openMembers = (shared, onChange) => SharedDocuments.openMembers(shared, onChange);

/** Bandeau « Travailler à plusieurs » ou « Setlist partagée », et ses boutons. */
export const createSharingBar = (shared, actions) =>
  SharedDocuments.createSharingBar(shared, actions);

/** Enregistre sans relancer l'échange avec les autres membres : le changement en vient. */
export function saveSharedOnly() {
  storeCatalogue(getCurrentProfileId(), getData());
  scheduleBackup();
  scheduleSync();
}

const isShared = (item) => Boolean(item?.sh?.id);
export const listSharedSetlists = () => (getData().setlists || []).filter(isShared);
/** Setlists, programmes de céilí, groupes et cours partagés. */
export function listShared() {
  const { kelly = [], bands = [], studs = [] } = getData();
  return [...listSharedSetlists(), ...[...kelly, ...bands, ...studs].filter(isShared)];
}

/** Fenêtre « 📤 Partager » : `{ tunes, sets, label, setlist }` (js/features/share/). */
/** Contenu d'un code « TCQ1:… » reçu ; échoue s'il est abîmé. */
export const decodeShareCode = (code) => Share.decode(code);
export const openShareWindow = (shared) => Share.openShareWindow(shared);
export const shareTune = (tune) => openShareWindow({ tunes: [tune], label: tune.title });
