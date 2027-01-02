/**
 * Ce qui peut être partagé et modifié à plusieurs : setlist, programme de céilí, groupe, cours.
 * `L.sh` : partage `{ id, own, by, at }` ; `L.shb` : dernière version commune `{ rev, data }`.
 * `L.jn` : rejoint sur invitation, gardé pour soi seul (js/bridges/sharing.js, `hasJoined`).
 */

export const SETLIST = "setlist";
export const CEILIDH = "kelly";
export const BAND = "band";
export const COURSE = "cours";

/** Répertoire de céilí d'un groupe : rangé avec les programmes sur le serveur. */
const REPERTOIRE = "rep";

/** Mots de chaque sorte, pour écrire les phrases. */
const WORDS = {
  [SETLIST]: {
    title: "Setlist",
    this: "cette setlist",
    the: "la setlist",
    isFeminine: true,
  },
  [CEILIDH]: { title: "Programme", this: "ce programme", the: "le programme" },
  [REPERTOIRE]: { title: "Répertoire", this: "ce répertoire", the: "le répertoire" },
  [BAND]: { title: "Groupe", this: "ce groupe", the: "l’espace du groupe" },
  [COURSE]: { title: "Suivi de cours", this: "ce cours", the: "la fiche de cours" },
};
export const getWords = (shared) => WORDS[shared.rep ? REPERTOIRE : getKind(shared)];
/** Accord au féminin : `agree(setlist, "partagé")` → « partagée ». */
export const agree = (shared, word) => (getWords(shared).isFeminine ? `${word}e` : word);

export function getKind(shared) {
  if (shared.band) return BAND;
  if (shared.cours) return COURSE;
  return Array.isArray(shared.items) ? SETLIST : CEILIDH;
}

const BAND_PREFIX = "👥 Groupe · ";
const REPERTOIRE_PREFIX = "💃 Répertoire · ";
const COURSE_PREFIX = "🎓 Cours · ";

/** Titre enregistré sur le serveur : il dit aussi si c'est un groupe ou un cours. */
export function getServerTitle(shared) {
  if (shared.band) return BAND_PREFIX + shared.name;
  if (shared.cours) return COURSE_PREFIX + shared.name;
  return shared.rep ? REPERTOIRE_PREFIX + shared.name : shared.name;
}

/** Sorte de partage d'une invitation. Un serveur ancien range groupes et cours avec les céilí. */
export function getInvitationKind({ shared_docs: document }) {
  const { kind, title = "" } = document || {};
  if (kind === COURSE || title?.startsWith(COURSE_PREFIX)) return COURSE;
  if (kind === BAND || title?.startsWith(BAND_PREFIX)) return BAND;
  return kind || SETLIST;
}

/** Répertoire de céilí d'un groupe, reconnu à son titre. */
export const isRepertoireInvitation = ({ shared_docs: document }) =>
  Boolean(document?.title?.startsWith(REPERTOIRE_PREFIX));

export const describeInvitationKind = (invitation) =>
  (isRepertoireInvitation(invitation) && "ce répertoire céilí") ||
  {
    [COURSE]: "cette fiche de cours",
    [BAND]: "ce groupe",
    [CEILIDH]: "ce programme céilí",
  }[getInvitationKind(invitation)] ||
  "cette setlist";
