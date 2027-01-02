/**
 * Qui connaît quoi dans un programme : `kn`, `{ [morceau]: { [pseudo]: réponse } }`, dans le programme
 * pour que chacun voie les réponses des autres. « _ » : quelqu'un sans compte. Une fois le céilí passé
 * (`day`), un morceau que l'on apprenait est connu, sauf si l'on répond autre chose.
 */
import { normalizeTitle } from "../../../core/tunes/titles.js";
import { describeItem } from "./items.js";

export const UNKNOWN = 0;
export const KNOWN = 1;
export const LEARNING = 2;
const NOBODY = "_";

export const getLineKey = ({ id, t: title }, { r: rhythm }) =>
  id == null ? `t:${normalizeTitle(title || "")}-${rhythm}` : String(id);

/**
 * `[{ rhythm, lines }]` ; une ligne par morceau, à sa première place :
 * `{ key, tune, item, set, figure, number, rhythm }`.
 */
export function listKnowledge({ sets }) {
  const lines = new Map();
  for (const set of sets) {
    set.figs.forEach((figure, index) => {
      for (const item of figure.items) {
        const tune = describeItem(item);
        const key = getLineKey(item, figure);
        if (!tune || lines.has(key)) continue;
        lines.set(key, { key, tune, item, set, figure, number: index + 1, rhythm: figure.r });
      }
    });
  }
  const rhythms = [...new Set([...lines.values()].map(({ rhythm }) => rhythm))];
  return rhythms.map((rhythm) => ({
    rhythm,
    lines: [...lines.values()].filter((line) => line.rhythm === rhythm),
  }));
}

const isPast = ({ day }) => Boolean(day) && day < new Date().toISOString().slice(0, 10);
const settle = (program, answer) => (answer === LEARNING && isPast(program) ? KNOWN : answer);

/** `KNOWN`, `LEARNING`, `UNKNOWN`, ou rien sans réponse. */
export const getOwnAnswer = (program, key, pseudo) =>
  settle(program, program.kn?.[key]?.[pseudo || NOBODY]);

/** `answer` absent : enlève la réponse. */
export function setOwnAnswer(program, key, pseudo, answer) {
  const name = pseudo || NOBODY;
  const given = { ...program.kn?.[key] };
  if (answer === undefined) delete given[name];
  else given[name] = answer;
  program.kn = { ...program.kn, [key]: given };
}

/** Pseudos des autres musiciens, par réponse : `{ [KNOWN]: [], [LEARNING]: [], [UNKNOWN]: [] }`. */
export function listOtherAnswers(program, key, pseudo) {
  const others = { [KNOWN]: [], [LEARNING]: [], [UNKNOWN]: [] };
  for (const [name, answer] of Object.entries(program.kn?.[key] || {})) {
    if (name !== NOBODY && name !== pseudo) others[settle(program, answer)]?.push(name);
  }
  return others;
}

/**
 * Reprend ce que j'ai déjà répondu, sans compte ou dans un autre programme (`others`, du plus ancien au
 * plus récent), pour les morceaux où je n'ai encore rien dit ici.
 */
export function adoptAnswers(program, others, keys, pseudo) {
  for (const key of keys) {
    if (getOwnAnswer(program, key, pseudo) !== undefined) continue;
    const former = [...others, program]
      .map((other) => getOwnAnswer(other, key, pseudo) ?? getOwnAnswer(other, key, ""))
      .filter((answer) => answer !== undefined);
    if (former.length) setOwnAnswer(program, key, pseudo, former[former.length - 1]);
  }
}

/** Clés des morceaux que quelqu'un ne connaît pas, d'après sa dernière réponse. */
export function listUnknownKeys(programs) {
  const latest = new Map();
  for (const { kn: answers = {} } of programs) {
    for (const [key, given] of Object.entries(answers)) {
      latest.set(key, { ...latest.get(key), ...given });
    }
  }
  return [...latest]
    .filter(([, given]) => Object.values(given).includes(UNKNOWN))
    .map(([key]) => key);
}
