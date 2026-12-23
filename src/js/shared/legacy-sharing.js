/** Pont vers l'ancien code : pseudo, travail à plusieurs (élèves, setlists partagées). */
/* global MEP, SHBUSY, myPseudo, shAll, shSyncAll, shStart, shMembers, shTune, shBar,
   scoreFull, shareTunes */
import { createRandomId } from "./ids.js";
import { toElement } from "./legacy.js";

/** Pseudo déjà connu, sans interroger le serveur. */
export const getMyPseudo = () => MEP?.p;
/** Pseudo demandé au serveur si besoin ; vide sans compte ou sans connexion. */
export const fetchMyPseudo = async () => MEP?.p || (await myPseudo()) || "";

export const createId = () => createRandomId("b");
/** Copie d'un morceau à joindre à une fiche partagée. */
export const copyTuneForSharing = (tune) => shTune(tune);
export const openFullScore = (tuneId) => scoreFull(tuneId);

/** Va chercher les changements des autres musiciens, s'il y a des fiches partagées. */
export function syncSharedDocuments() {
  if (shAll().length && !SHBUSY) shSyncAll();
}
/** Partage une fiche ou une setlist. Rend `false` si la personne n'a pas de compte. */
export const startSharing = (shared) => shStart(shared);
export const openMembers = (shared, onChange) => shMembers(shared, onChange);

/** Bandeau « Travailler à plusieurs » ou « Setlist partagée », et ses boutons. */
export function createSharingBar(shared, { onStart, onMembers }) {
  const bar = toElement(shBar(shared));
  bar.getElementById("shgo")?.addEventListener("click", onStart);
  bar.getElementById("shmem")?.addEventListener("click", onMembers);
  return bar;
}

/** Fenêtre d'envoi à un autre musicien, avec les suites et la setlist jointes. */
export const openShareWindow = ({ tunes, sets, label, setlist }) =>
  shareTunes(tunes, sets, label, setlist);
