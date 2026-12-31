/**
 * Lit des accords tracés à la main : essaie toutes les façons de grouper les traits en signes, et
 * garde l'accord qui leur ressemble le plus. Aucun accès à l'écran.
 */
import { compareClouds, createCloud, getBox } from "./clouds.js";
import { SIGNS } from "./signs.js";
import { canEnd, FIRST_SIGNS, listNext } from "./spelling.js";

const MOST_STROKES = 4;
const BEAM = 40;
/** Au-delà, un groupe de traits ne ressemble pas à ce signe. */
const FARTHEST = 0.4;
/** Chaque signe coûte un peu : à ressemblance égale, le moins de signes possible. */
const SIGN_COST = 0.03;
const RATIO_COST = 0.05;
const LEARNED_BONUS = 0.75;
const USUAL_BONUS = 0.015;
/** Un signe rare n'est lu que s'il ressemble vraiment. */
const RARE = {
  "°": 0.05,
  ø: 0.05,
  "+": 0.03,
  "%": 0.03,
  N: 0.05,
  M: 0.04,
  2: 0.03,
  5: 0.03,
  1: 0.04,
};
/** Écart entre deux accords écrits dans la même case, en hauteurs de lettre. */
const CHORD_GAP = 0.45;
/** Le petit rond d'un accord diminué est plus petit que sa note. */
const SMALL = { "°": 0.62, ø: 0.85 };

const prepare = ({ sign, strokes }) => ({
  sign,
  cloud: createCloud(strokes),
  strokeCount: strokes.length,
});
const usualModels = SIGNS.map(prepare);

/**
 * `strokes` : `[[[x, y]]]`, dans l'ordre du tracé. `learned` : signes de la personne, comme SIGNS.
 * `usualChords` : accords attendus. Rend `[{ text, cost }]`, du plus au moins probable ; `text` :
 * les accords séparés par une espace.
 */
export function readInk(strokes, { learned = [], usualChords = [], isSingle = false } = {}) {
  if (!strokes.length) return [];
  const learnedModels = learned.map((model) => ({ ...prepare(model), isLearned: true }));
  const groups = createGroups(strokes, [...learnedModels, ...usualModels]);
  const usual = new Set(usualChords);
  const total = strokes.length;
  const steps = Array.from({ length: total + 1 }, () => []);
  steps[0].push({ text: "", cost: 0, branch: FIRST_SIGNS, word: "", box: null, tallest: 0 });

  for (let start = 0; start < total; start++) {
    for (const reading of keepBest(steps[start])) {
      for (let count = 1; count <= MOST_STROKES && start + count <= total; count++) {
        const group = groups[start][count];
        if (!group) continue;
        for (const next of extend(reading, group, isSingle)) steps[start + count].push(next);
      }
    }
  }
  const finished = steps[total]
    .filter(({ branch }) => canEnd(branch))
    .map(({ text, word, cost }) => ({ text, cost: cost - (usual.has(word) ? USUAL_BONUS : 0) }))
    .sort((a, b) => a.cost - b.cost);
  const seen = new Set();
  return finished.filter(({ text }) => !seen.has(text) && seen.add(text));

  /** Le même début lu de plusieurs façons : la meilleure suffit. */
  function keepBest(readings) {
    const known = new Set();
    return readings
      .sort((a, b) => a.cost - b.cost)
      .filter(({ text }) => !known.has(text) && known.add(text))
      .slice(0, BEAM);
  }

  function extend(reading, group, isOne) {
    const { branch, box, tallest, cost, text, word } = reading;
    const readings = [];
    for (const sign of listNext(branch)) add(sign, branch[sign], word + sign, text + sign);
    if (!isOne && box && canEnd(branch) && group.box.left - box.right > tallest * CHORD_GAP) {
      const bonus = usual.has(word) ? USUAL_BONUS : 0;
      for (const sign of listNext(FIRST_SIGNS)) {
        add(sign, FIRST_SIGNS[sign], sign, `${text} ${sign}`, bonus);
      }
    }
    return readings;

    function add(sign, nextBranch, nextWord, nextText, bonus = 0) {
      const distance = group.distances.get(sign);
      if (distance === undefined) return;
      const { height } = group.box;
      if (sign in SMALL && height > tallest * SMALL[sign]) return;
      readings.push({
        text: nextText,
        word: nextWord,
        branch: nextBranch,
        box: group.box,
        tallest: nextWord.length === 1 ? height : tallest,
        cost: cost + distance * group.count + SIGN_COST + (RARE[sign] || 0) - bonus,
      });
    }
  }
}

/** Par début, puis par nombre de traits : `{ box, distances }`, la ressemblance à chaque signe. */
function createGroups(strokes, models) {
  return strokes.map((_, start) =>
    Array.from({ length: MOST_STROKES + 1 }, (__, count) => {
      if (!count || start + count > strokes.length) return null;
      const group = strokes.slice(start, start + count);
      return { count, box: getBox(group), distances: compareAll(group, models) };
    }),
  );
}

function compareAll(strokes, models) {
  const cloud = createCloud(strokes);
  const distances = new Map();
  for (const { sign, cloud: model, isLearned } of models) {
    const ratioGap = Math.abs(Math.log(cloud.ratio / model.ratio)) * RATIO_COST;
    const share = isLearned ? LEARNED_BONUS : 1;
    const limit = Math.min(distances.get(sign) ?? FARTHEST, FARTHEST) / share - ratioGap;
    if (limit <= 0) continue;
    const distance = (compareClouds(cloud, model, limit) + ratioGap) * share;
    if (distance < (distances.get(sign) ?? FARTHEST)) distances.set(sign, distance);
  }
  return distances;
}
