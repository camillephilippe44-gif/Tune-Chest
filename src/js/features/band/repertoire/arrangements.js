/**
 * Anciennes suites arrangées du groupe (`rs`) → sets (`zs`), une seule fois : l'ancienne suite
 * reste enregistrée, marquée `mz`. Les identifiants sont calculés d'après les anciens : deux
 * membres qui convertissent en même temps ne créent pas de doublon.
 */
import { translate } from "../../../shared/legacy.js";
import { isGridFilled } from "../../../shared/legacy-songs.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { findBandTune } from "./sets.js";

const TUNE = "t";
const PASSAGES = { i: "Intro", b: "Break", r: "Transition", e: "Fin" };
const BARS_PER_BLOCK = 8;

/** Rend le nombre de suites converties. */
export function convertArrangements(band) {
  const arrangements = band.rs.filter(({ mz: isConverted }) => !isConverted);
  for (const arrangement of arrangements) {
    arrangement.mz = 1;
    const id = `z${arrangement.id}`;
    if (!band.zs.some((set) => set.id === id)) band.zs.push(convert(band, arrangement, id));
  }
  return arrangements.length;
}

function convert(band, { name, by: author, st: steps = [] }, id) {
  const nameStep = (step) => getStepName(band, steps, step);
  const elements = convertGrids(band, steps, nameStep);
  const notes = [describeOrder(steps, nameStep), ...describeStepNotes(steps, nameStep)];
  const text = notes.filter(Boolean).join("\n");
  return {
    id,
    name,
    it: listTunes(steps, nameStep),
    ...(elements.length && { g: { e: elements } }),
    ...(author && { by: author }),
    ...(text && { nt: text }),
  };
}

function getStepName(band, steps, step) {
  if (step.k !== TUNE) return step.nm || translate(PASSAGES[step.k]);
  return findBandTune(band, step.tid)?.title || step.ti || "";
}

/** « Titre · tour 2 » : à quel tour du morceau en est cette étape. */
function nameTurn(steps, step, nameStep) {
  if (step.k !== TUNE) return nameStep(step);
  const previous = steps.slice(0, steps.indexOf(step) + 1);
  const turn = previous.filter(({ k, tid }) => k === TUNE && tid === step.tid).length;
  return `${nameStep(step)} · ${translate("tour")} ${turn}`;
}

function listTunes(steps, nameStep) {
  const items = [];
  for (const step of steps) {
    if (step.k !== TUNE || items.some(({ tid }) => tid === step.tid)) continue;
    items.push({ id: `z${step.id}`, tid: step.tid, ti: nameStep(step) });
  }
  return items;
}

/** Déroulé, comme « Intro (4 mes.) → The Butterfly ×3 ». */
function describeOrder(steps, nameStep) {
  const groups = [];
  for (const step of steps) {
    const group = groups[groups.length - 1];
    const isSameTune = step.k === TUNE && group?.[0].k === TUNE && group[0].tid === step.tid;
    if (isSameTune) group.push(step);
    else groups.push([step]);
  }
  return groups
    .map(([step, ...others]) => {
      if (step.k === TUNE) return `${nameStep(step)} ×${others.length + 1}`;
      return nameStep(step) + (step.b ? ` (${step.b} mes.)` : "");
    })
    .join(" → ");
}

const describeStepNotes = (steps, nameStep) =>
  steps
    .filter(({ nt: note }) => note)
    .map((step) => `${nameTurn(steps, step, nameStep)} : ${step.nt}`);

/** Une grille identique à celle du tour d'avant n'est pas répétée. */
function convertGrids(band, steps, nameStep) {
  const lastGrids = {};
  return steps.flatMap((step) => {
    const isTune = step.k === TUNE;
    const known = isTune ? lastGrids[step.tid] : undefined;
    const tuneGrid = isTune && !known && findBandTune(band, step.tid)?.grid;
    const grid = [step.grid, tuneGrid].find((candidate) => candidate && isGridFilled(candidate));
    if (!grid || isSameGrid(grid, known)) return [];
    if (isTune) lastGrids[step.tid] = grid;
    const title = { id: `zh${step.id}`, k: "h", tx: nameTurn(steps, step, nameStep) };
    return [title, ...convertGrid(grid, step.id)];
  });
}

const isSameGrid = (a, b) =>
  Boolean(b) &&
  JSON.stringify([a.m, a.rep || [], a.capo || 0]) ===
    JSON.stringify([b.m, b.rep || [], b.capo || 0]);

/** Blocs de 8 mesures, en accords entendus. Une mesure vide prolonge l'accord d'avant (« % »). */
function convertGrid({ m: bars, rep: repeats = [], capo = 0 }, stepId) {
  const elements = [];
  for (let block = 0; block * BARS_PER_BLOCK < bars.length; block++) {
    const start = block * BARS_PER_BLOCK;
    const element = {
      id: `zs${block}${stepId}`,
      k: "s",
      m: bars.slice(start, start + BARS_PER_BLOCK).map((bar, index) => {
        if (bar?.length) return bar.map((chord) => (capo ? transposeChord(chord, -capo) : chord));
        return start + index ? ["%"] : [];
      }),
    };
    if (repeats[block] > 1) element.rp = repeats[block];
    elements.push(element);
  }
  return elements;
}
