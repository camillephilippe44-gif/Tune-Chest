/**
 * Un set comme on le joue au céilí : chaque morceau autant de fois que prévu, sans les parties
 * enlevées, au tempo de sa figure. Calcul pur, testé par tests/unit/ceilidh-danced.test.mjs.
 */
import { readMeter, readRhythmTempo } from "../../../core/rhythm-tempos.js";
import { getItemTune, listItemUnits, listRemoved } from "./items.js";
import { getTempo } from "./tempos.js";

/**
 * Passages joués d'un tour, en rondes : `[{ start, end }]`, ou `null` pour le tour entier. Ce qui se
 * suit forme un seul passage ; `end` manque jusqu'à la fin du morceau.
 */
export function listRanges(units, missing, barLength) {
  if (!missing.length || !units.length) return null;
  const ranges = [];
  let bar = 0;
  units.forEach(({ bars }, index) => {
    const start = bar * barLength;
    bar += bars;
    if (missing.includes(index)) return;
    const end = index === units.length - 1 ? undefined : bar * barLength;
    const previous = ranges[ranges.length - 1];
    if (previous?.end === start) previous.end = end;
    else ranges.push({ start, end });
  });
  return ranges;
}

const getBarLength = (abc) => {
  const [beats, unit] = readMeter(abc);
  return beats / unit;
};

/**
 * `[{ tune, figure, number, turns, tempo, family }]` ; `turns` : les passages de chaque tour ;
 * `family` : le rythme écrit dans la partition, dont le tempo sert de base au lecteur.
 */
export function listDanced({ name, figs }) {
  return figs.flatMap((figure, index) =>
    figure.items.flatMap((item) => {
      const tune = getItemTune(item);
      if (!tune?.abc) return [];
      const units = item.p ? listItemUnits(item) : [];
      const barLength = getBarLength(tune.abc);
      return {
        tune,
        figure,
        number: index + 1,
        turns: listRemoved(item).map((missing) => listRanges(units, missing, barLength)),
        tempo: getTempo(figure, name),
        family: readRhythmTempo(tune.abc).family,
      };
    }),
  );
}
