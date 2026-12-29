/**
 * Setlists d'un groupe. Calcul pur, testé par tests/unit/band-setlists.test.mjs.
 *
 * Une setlist : `{ id, name, date, lieu, nt: notes, ev: date de l'agenda, items,
 * pr et prs: durées moyennes d'une présentation (setlists/duration/total.js), by, mod: dernier changement,
 * ok: validation, hist: versions remplacées, props: propositions }` ; `mod` et `ok` : `{ by, at }`.
 * En préparation, tout le monde la modifie ; validée, elle ne change que par une proposition.
 */
import { createRandomId } from "../../../shared/ids.js";
import { copyData, last } from "../../../shared/lists.js";
import { isSameData, mergeChanges } from "../../../shared/merge.js";

const CONTENT = ["name", "date", "lieu", "ev", "nt", "pr", "prs", "items"];
const MAX_VERSIONS = 20;
const MAX_CLOSED_PROPOSALS = 15;
/** Les changements d'une même personne, à la suite, ne font qu'une version. */
const SAME_WORK_MS = 60 * 60 * 1000;

/** Pourquoi une version a été remplacée. */
export const EDITED = "e";
export const ADOPTED = "a";
export const RESTORED = "r";

/** Ce qu'est devenue une proposition ; ouverte, elle n'a pas d'état. */
export const KEPT_APART = "s";
export const DISMISSED = "x";

const sign = (author) => ({ by: author || "", at: new Date().toISOString() });
const createId = () => createRandomId("l");

/** Copie du nom, de la date, du lieu et des titres. */
export function takeContent(source) {
  const content = {};
  for (const name of CONTENT)
    if (source[name] || source[name] === 0) content[name] = copyData(source[name]);
  content.items ??= [];
  return content;
}

function setContent(target, content) {
  for (const name of CONTENT) delete target[name];
  Object.assign(target, takeContent(content));
}

/** Chaque titre a un identifiant, pour suivre ses déplacements. */
export function identifyItems({ items }) {
  for (const item of items) item.uid ||= createRandomId("x");
}

/** Nouvelle setlist, vide ou reprise de `content`. */
export function createSetlist(content, author, id = createId()) {
  const setlist = { id, ...takeContent(content), by: author || "", mod: sign(author) };
  identifyItems(setlist);
  return setlist;
}

export const isValidated = ({ ok }) => Boolean(ok);
export function validate(setlist, author) {
  setlist.ok = sign(author);
}
export function reopen(setlist) {
  delete setlist.ok;
}

// Historique
function keepVersion(setlist, content, reason, author) {
  const version = { id: createId(), a: reason, ...sign(author), c: takeContent(content) };
  setlist.hist = [...(setlist.hist || []), version].slice(-MAX_VERSIONS);
}

/** Garde la version d'avant un changement fait directement. Rend `false` si rien n'a changé. */
export function recordEdit(setlist, before, author) {
  identifyItems(setlist);
  if (isSameData(before, takeContent(setlist))) return false;
  const latest = last(setlist.hist || []);
  const isSameWork =
    latest?.a === EDITED &&
    latest.by === (author || "") &&
    Date.now() - new Date(latest.at) < SAME_WORK_MS;
  if (!isSameWork) keepVersion(setlist, before, EDITED, author);
  setlist.mod = sign(author);
  return true;
}

function replaceContent(setlist, content, reason, author) {
  keepVersion(setlist, setlist, reason, author);
  setContent(setlist, content);
  identifyItems(setlist);
  setlist.mod = sign(author);
}

/** Reprend une ancienne version ; celle d'aujourd'hui rejoint l'historique. */
export const restoreVersion = (setlist, version, author) =>
  replaceContent(setlist, version.c, RESTORED, author);

// Propositions
/** `dr` : brouillon, que seul son auteur voit ; `base` : la setlist au moment de la proposition. */
export function startProposal(setlist, author, content = setlist) {
  identifyItems(setlist);
  const proposal = {
    id: createId(),
    ...sign(author),
    dr: 1,
    base: takeContent(setlist),
    ...takeContent(content),
  };
  identifyItems(proposal);
  setlist.props = [...(setlist.props || []), proposal];
  return proposal;
}

export function sendProposal(proposal, message) {
  delete proposal.dr;
  proposal.at = new Date().toISOString();
  if (message) proposal.msg = message;
  else delete proposal.msg;
}

export const isDraft = ({ dr }) => Boolean(dr);
export const isOpen = ({ dr, st }) => !dr && !st;
export const listOpenProposals = ({ props = [] }) => props.filter(isOpen);
export const listClosedProposals = ({ props = [] }) => props.filter(({ st }) => st);
export const findDraft = ({ props = [] }, author) =>
  props.find((proposal) => isDraft(proposal) && proposal.by === (author || ""));

/** Ce que deviendrait la setlist : la proposition, et ce qui a changé entre-temps ailleurs. */
export const applyProposal = (setlist, { base, ...proposal }) =>
  mergeChanges(base, takeContent(proposal), takeContent(setlist));

export function closeProposal(setlist, proposal, state, author) {
  Object.assign(proposal, { st: state, cl: sign(author) });
  const oldest = listClosedProposals(setlist).slice(0, -MAX_CLOSED_PROPOSALS);
  setlist.props = setlist.props.filter((other) => !oldest.includes(other));
}

export function reopenProposal(proposal) {
  delete proposal.st;
  delete proposal.cl;
}

export function adoptProposal(setlist, proposal, author) {
  replaceContent(setlist, applyProposal(setlist, proposal), ADOPTED, author);
  closeProposal(setlist, proposal, ADOPTED, author);
}

export function removeProposal(setlist, proposal) {
  setlist.props = setlist.props.filter((other) => other !== proposal);
}

/** « D'accord », ou le retire. */
export function toggleAgreement(proposal, author) {
  proposal.yes ??= {};
  if (proposal.yes[author]) delete proposal.yes[author];
  else proposal.yes[author] = 1;
}

export function reply(proposal, text, author) {
  proposal.rep = [...(proposal.rep || []), { id: createId(), ...sign(author), tx: text }];
}

// Date de l'agenda
/** La setlist suit la date et le lieu du concert auquel elle est liée. */
export function linkToEvent(setlist, event) {
  if (!event) {
    delete setlist.ev;
    return;
  }
  Object.assign(setlist, { ev: event.id, date: event.d, lieu: event.lieu || "" });
}
/** Une setlist déjà prévue à un autre concert lui reste : ce concert en reçoit une copie. */
export function pickForEvent(band, setlist, event, author) {
  const isTaken = setlist.ev && band.ev.some(({ id }) => id === setlist.ev);
  const picked = isTaken ? createSetlist(setlist, author) : setlist;
  if (isTaken) band.sls.push(picked);
  linkToEvent(picked, event);
  return picked;
}
export function updateLinkedSetlists({ sls = [] }, event) {
  for (const setlist of sls) if (setlist.ev === event.id) linkToEvent(setlist, event);
}
export function forgetEvent({ sls = [] }, event) {
  for (const setlist of sls) if (setlist.ev === event.id) linkToEvent(setlist, null);
}

/** À venir ou sans date (la plus proche d'abord), et passées (la plus récente d'abord). */
export function sortSetlists(setlists, today) {
  const byDate = (a, b) =>
    (a.date || "9999").localeCompare(b.date || "9999") || a.name.localeCompare(b.name);
  const isPast = ({ date }) => Boolean(date) && date < today;
  return {
    upcoming: setlists.filter((setlist) => !isPast(setlist)).sort(byDate),
    past: setlists.filter(isPast).sort(byDate).reverse(),
  };
}
