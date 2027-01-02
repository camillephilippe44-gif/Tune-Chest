/** Vitesse du lecteur pour jouer un morceau au tempo de sa figure. */
import { readRhythmTempo } from "../../core/rhythm-tempos.js";
import { getRhythmTempo } from "../../shared/playback/rhythm-tempo.js";
import { listFigureTunes } from "./model/programs.js";
import { getTempo } from "./model/tempos.js";

/** En pour cent du tempo que l'on a choisi pour ce rythme. */
export const toPercent = (tempo, family) => (tempo / getRhythmTempo(family)) * 100;

/** Partitions de plusieurs sets et leur vitesse : `{ scores, speeds }`. */
export function listScoresAtTempo(sets) {
  const played = sets.flatMap(({ name, figs }) =>
    figs.flatMap((figure) =>
      listFigureTunes(figure)
        .filter(({ abc }) => abc)
        .map(({ abc }) => ({
          abc,
          speed: toPercent(getTempo(figure, name), readRhythmTempo(abc).family),
        })),
    ),
  );
  return { scores: played.map(({ abc }) => abc), speeds: played.map(({ speed }) => speed) };
}
