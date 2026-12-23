/** Mesures d'une partition, pour suivre la grille pendant la lecture. Durées en rondes. */
import { getMeter, getPickup, markBars, orderBars } from "../../../shared/music/score-bars.js";
import { getWholeDuration } from "../../../shared/score-view/abcjs-timing.js";
import { readScore } from "./hidden-score.js";

/**
 * Rend `null` si la partition est illisible, sinon :
 * `barLength`, `pickup` (levée), `barCount` ; `marks` : `[{ position, bar }]`, début des notes dans
 * le texte ; `times` : `[{ time, position, order }]`, `order` = rang de la mesure jouée ;
 * `playedBars` : numéro de la mesure de chaque rang.
 */
export const measureScore = (abc) =>
  readScore(abc, (visual) => ({ ...measureBars(visual), ...readTimes(visual) }));

function measureBars(visual) {
  const { length: barLength } = getMeter(visual);
  const pickup = getPickup(visual);
  const notes = visual
    .setUpAudio({})
    .tracks.flat()
    .filter(({ cmd }) => cmd === "note");
  const end = Math.max(0, ...notes.map(({ start, duration }) => start + duration));
  return { barLength, pickup, barCount: Math.max(1, Math.round((end - pickup) / barLength)) };
}

function readTimes(visual) {
  const { noteTimings: timings } = visual;
  const millisecondsPerWhole = getWholeDuration(visual);
  if (!millisecondsPerWhole || !timings?.length) return { marks: [], times: [], playedBars: null };
  const marks = markBars(visual);
  const { orders, playedBars } = orderBars(timings, marks);
  return {
    marks,
    times: timings.map(({ milliseconds, startChar }, index) => ({
      time: milliseconds / millisecondsPerWhole,
      position: startChar ?? null,
      order: orders[index],
    })),
    playedBars,
  };
}
