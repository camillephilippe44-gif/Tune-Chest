/** Pseudo, travail à plusieurs (élèves, setlists partagées). */
import { app } from "./registry.js";
import { getKnownPseudo, loadPseudo } from "../services/members.js";
import { createRandomId } from "../shared/ids.js";

export { getKnownPseudo as getMyPseudo };
import { scheduleBackup, scheduleSync } from "./account.js";
import { getCurrentProfileId, storeCatalogue } from "./profiles.js";
import { getData } from "./common.js";

/** Pseudo demandé au serveur si besoin ; vide sans compte ou sans connexion. */
export const fetchMyPseudo = async () => getKnownPseudo() || (await loadPseudo()) || "";

export const createId = () => createRandomId("b");
/** Copie d'un morceau à joindre à une fiche partagée. */
export const copyTuneForSharing = (tune) => app.sharedDocuments.copyTune(tune);
export const openFullScore = (tuneId) => app.openFullScore(tuneId);

/** Va chercher les changements des autres musiciens, s'il y a des fiches partagées. */
export const syncSharedDocuments = () => app.sharedDocuments.syncAll();
/** Partage une fiche ou une setlist. Rend `false` si la personne n'a pas de compte. */
export const startSharing = (shared) => app.sharedDocuments.startSharing(shared);
export const openMembers = (shared, onChange) => app.sharedDocuments.openMembers(shared, onChange);

/** Membres d'un partage : `[{ user_id, pseudo, role, status }]`. Ces trois-là échouent sans réseau. */
export const fetchMembers = (shared) => app.sharedDocuments.fetchMembers(shared);
export const inviteTo = (shared, userId) => app.sharedDocuments.invite(shared, userId);
export const removeFrom = (shared, userId) => app.sharedDocuments.removeMember(shared, userId);

/** Musiciens qui ont un compte : `[{ user_id, pseudo, prenom, nom }]`, sans moi. */
export const searchMusicians = (query) => app.sharedDocuments.searchMusicians(query);

/** Bandeau « Travailler à plusieurs » ou « Setlist partagée », et ses boutons. */
export const createSharingBar = (shared, actions) =>
  app.sharedDocuments.createSharingBar(shared, actions);

/** Enregistre sans relancer l'échange avec les autres membres : le changement en vient. */
export function saveSharedOnly() {
  storeCatalogue(getCurrentProfileId(), getData());
  scheduleBackup();
  scheduleSync();
}

const isShared = (item) => Boolean(item?.sh?.id);
export const listSharedSetlists = () => (getData().setlists || []).filter(isShared);
/** Setlists, programmes et répertoires de céilí, groupes et cours partagés. */
export function listShared() {
  const { kelly = [], kreps = [], bands = [], studs = [] } = getData();
  return [...listSharedSetlists(), ...[...kelly, ...kreps, ...bands, ...studs].filter(isShared)];
}

/** Fenêtre « 📤 Partager » : `{ tunes, sets, label, setlist }` (js/features/share/). */
/** Contenu d'un code « TCQ1:… » reçu ; échoue s'il est abîmé. */
export const decodeShareCode = (code) => app.share.decode(code);
export const openShareWindow = (shared) => app.share.openShareWindow(shared);
/** Menu « 📤 Exporter » d'un morceau ; `grid` : celle qu'on a sous les yeux. */
export const openTuneExport = (tune, options) => app.share.openTuneExport(tune, options);

/** Rejoint sur invitation, et non créé ici ; reste vrai pour la copie gardée après un départ. */
export const hasJoined = ({ sh: sharing, jn: isJoined }) =>
  Boolean(isJoined || (sharing && !sharing.own));

/** Le partage s'arrête : ce qui reste devient une copie personnelle. */
export function detach(shared) {
  if (hasJoined(shared)) shared.jn = 1;
  delete shared.sh;
  delete shared.shb;
}
