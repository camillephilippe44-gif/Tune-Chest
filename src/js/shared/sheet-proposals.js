/**
 * Corrections proposées sur la grille d'un autre (member-sheets.js) : rien ne change tant que son
 * auteur ne les a pas acceptées. Calcul pur, testé.
 *
 * Champ `gp` : `[{ id, o, u, by, at, b, g }]`. `o` : propriétaire de la grille à corriger ; `u` et
 * `by` : compte et pseudo de celui qui propose ; `b` : la grille quand il a commencé ; `g` : la
 * corrigée ; `at` : date d'envoi, absente tant qu'elle n'est pas envoyée.
 */
import { createRandomId } from "./ids.js";
import { copyData } from "./lists.js";
import { findSheetPlace, GROUP, SET_FIELD } from "./member-sheets.js";
import { isSameData, mergeChanges } from "./merge.js";

/** « Propriétaire » d'une feuille proposée : ce début, puis le numéro de la proposition. */
const START = "p:";
export const toProposalOwner = ({ id }) => START + id;
export const isProposalOwner = (owner) => String(owner || "").startsWith(START);
export const findProposal = ({ gp: proposals = [] }, owner) =>
  proposals.find((proposal) => toProposalOwner(proposal) === owner) || null;

const findTarget = (holder, { o: owner }, field) => {
  const place = findSheetPlace(holder, owner, field);
  return place?.holder[place.field] ? place : null;
};

/** Propositions que je peux voir : les envoyées, et la mienne, si la grille existe encore. */
export const listProposals = (holder, me, field = SET_FIELD) =>
  (holder.gp || []).filter(
    (proposal) => (proposal.at || proposal.u === me) && findTarget(holder, proposal, field),
  );

/** Compte de celui qui décide ; vide si on ne sait pas qui a écrit la grille du groupe. */
const getDecider = (holder, { o: owner }) => (owner === GROUP ? holder.gb?.id || "" : owner);

/** L'auteur de la grille ; s'il est inconnu, tout autre membre que celui qui propose. */
export function canDecide(holder, proposal, me) {
  const decider = getDecider(holder, proposal);
  return decider ? decider === me : proposal.u !== me;
}

/** Ma proposition pour cette grille : celle déjà commencée, ou une nouvelle copie à corriger. */
export function startProposal(holder, owner, { id: me, by }, field = SET_FIELD) {
  const known = holder.gp?.find((proposal) => proposal.u === me && proposal.o === owner);
  if (known) return known;
  const place = findSheetPlace(holder, owner, field);
  const sheet = place.holder[place.field];
  const proposal = {
    id: createRandomId("q"),
    o: owner,
    u: me,
    by,
    b: copyData(sheet),
    g: copyData(sheet),
  };
  holder.gp = [...(holder.gp || []), proposal];
  return proposal;
}

export const isUnchanged = ({ b: before, g: sheet }) =>
  !sheet?.e?.length || isSameData(before, sheet);

export function dropProposal(holder, { id }) {
  holder.gp = (holder.gp || []).filter((proposal) => proposal.id !== id);
  if (!holder.gp.length) delete holder.gp;
}

/** La grille prend les corrections ; ce que son auteur a changé entre-temps reste. */
export function adoptProposal(holder, proposal, field = SET_FIELD) {
  const place = findTarget(holder, proposal, field);
  if (place) {
    const current = place.holder[place.field];
    place.holder[place.field] = copyData(mergeChanges(proposal.b, proposal.g, current));
  }
  dropProposal(holder, proposal);
}

/** Mesures et lignes corrigées : `[{ elementId, barIndex }]`, sans `barIndex` pour un élément neuf. */
export function listCorrections({ b: before, g: sheet }) {
  const known = new Map((before?.e || []).map((element) => [element.id, element]));
  return (sheet?.e || []).flatMap((element) => {
    const { id: elementId, m: bars = [] } = element;
    const previous = known.get(elementId);
    if (!previous) return [{ elementId }];
    const places = bars.flatMap((bar, barIndex) =>
      isSameData(bar, previous.m?.[barIndex]) ? [] : [{ elementId, barIndex }],
    );
    if (places.length) return places;
    return isSameData(element, previous) ? [] : [{ elementId }];
  });
}
