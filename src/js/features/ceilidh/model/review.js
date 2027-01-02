/**
 * Parcours d'un programme partagé : envoyé aux musiciens (`sent`), discuté, puis validé (`ok`), deux
 * dates. Un invité ne remplace pas un morceau, il le propose : `props`,
 * `{ [id]: { by, at, fig, key, item } }`, où `fig` et `key` désignent la figure et le morceau remplacé.
 * `told` : ce que chaque musicien a déjà annoncé au créateur. Calcul pur, testé par
 * tests/unit/ceilidh-review.test.mjs.
 */
import { createRandomId } from "../../../shared/ids.js";
import {
  KNOWN,
  LEARNING,
  UNKNOWN,
  getLineKey,
  getOwnAnswer,
  listKnowledge,
  setOwnAnswer,
} from "./knowledge.js";

/** Le créateur décide ; un programme non partagé est à soi. */
export const canDecide = ({ sh: sharing }) => !sharing || Boolean(sharing.own);
export const isSent = ({ sh: sharing, sent }) => Boolean(sharing && sent);
export const mustPropose = (program) => isSent(program) && !canDecide(program);

export function markSent(program, date = new Date()) {
  program.sent = date.toISOString();
  delete program.ok;
}
export function validate(program, date = new Date()) {
  program.ok = date.toISOString();
}
export function reopen(program) {
  delete program.ok;
}

/** Celui qui propose un morceau le connaît. */
export function addProposal(program, { figure, replaced, item, pseudo }) {
  const key = getLineKey(replaced, figure);
  const former = Object.entries(program.props || {}).find(
    ([, one]) => one.by === pseudo && one.fig === figure.uid && one.key === key,
  );
  const id = former?.[0] || createRandomId("p");
  const proposal = { by: pseudo, at: new Date().toISOString(), fig: figure.uid, key, item };
  program.props = { ...program.props, [id]: proposal };
  setOwnAnswer(program, getLineKey(item, figure), pseudo, KNOWN);
}

export function removeProposal(program, id) {
  delete program.props[id];
}

/** `[{ id, by, item, place }]` ; `place` : `{ set, figure, number, replaced }`, absent si parti. */
export const listProposals = (program) =>
  Object.entries(program.props || {})
    .sort(([, a], [, b]) => a.at.localeCompare(b.at))
    .map(([id, proposal]) => ({ id, ...proposal, place: findPlace(program, proposal) }));

function findPlace({ sets }, { fig: uid, key }) {
  for (const set of sets) {
    const index = set.figs.findIndex((figure) => figure.uid === uid);
    const figure = set.figs[index];
    const replaced = figure?.items.find((item) => getLineKey(item, figure) === key);
    if (replaced) return { set, figure, number: index + 1, replaced };
  }
  return null;
}

/** Rend `false` si le morceau à remplacer n'est plus là. */
export function acceptProposal(program, id) {
  const place = findPlace(program, program.props[id]);
  if (!place) return false;
  const { items } = place.figure;
  items.splice(items.indexOf(place.replaced), 1, program.props[id].item);
  removeProposal(program, id);
  return true;
}

const listLines = (program) => listKnowledge(program).flatMap(({ lines }) => lines);

/** Réponses d'un musicien : `{ total, waiting, known, learning, unknown: [lignes], proposals }`. */
export function countAnswers(program, pseudo) {
  const lines = listLines(program);
  const list = (wanted) => lines.filter(({ key }) => getOwnAnswer(program, key, pseudo) === wanted);
  return {
    total: lines.length,
    waiting: list(undefined).length,
    known: list(KNOWN).length,
    learning: list(LEARNING).length,
    unknown: list(UNKNOWN),
    proposals: listProposals(program).filter(({ by }) => by === pseudo).length,
  };
}

/** Morceaux que quelqu'un ne connaît pas : `[{ ...ligne, names }]`. */
export function listDoubts(program) {
  return listLines(program)
    .map((line) => ({ ...line, names: listUnknowing(program, line) }))
    .filter(({ names }) => names.length);
}
const listUnknowing = ({ kn: answers = {} }, { key }) =>
  Object.entries(answers[key] || {})
    .filter(([name, answer]) => answer === UNKNOWN && name !== "_")
    .map(([name]) => name);

const sign = ({ known, learning, unknown, proposals }) =>
  [known, learning, unknown.length, proposals].join("-");

/** `"first"` : tout est répondu, rien n'est annoncé ; `"again"` : changé depuis ; sinon rien. */
export function getNews(program, pseudo) {
  if (!mustPropose(program) || !pseudo) return null;
  const answers = countAnswers(program, pseudo);
  const told = program.told?.[pseudo];
  if (!answers.total || answers.waiting || told === sign(answers)) return null;
  return told ? "again" : "first";
}
export function markTold(program, pseudo) {
  program.told = { ...program.told, [pseudo]: sign(countAnswers(program, pseudo)) };
}
