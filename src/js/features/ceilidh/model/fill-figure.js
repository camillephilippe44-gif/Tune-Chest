/** Remplit une figure avec des morceaux dont les mesures tombent juste, tirés au hasard. */

const MAX_TUNES = 4;
/** Une figure longue demande au moins deux morceaux. */
const LONG_FIGURE = 64;
/** Dépassement encore proposé quand rien ne tombe juste. */
const MAX_OVERRUN = 8;
const MAX_ATTEMPTS = 40000;
/** Nombre de fois où l'on joue un morceau : deux ou trois, sinon quatre, sinon une. */
const USUAL_REPEATS = [2, 3];
const OTHER_REPEATS = [4, 1];

/**
 * `tunes` : `[{ id, bars }]`. Rend `{ items: [{ id, k: nombre de fois }], gap }`, où `gap` est le
 * nombre de mesures en trop ou en moins ; `null` sans aucun morceau.
 */
export function chooseTunes(barCount, tunes, random = Math.random) {
  const shuffle = (list) =>
    list
      .map((item) => [random(), item])
      .sort(([a], [b]) => a - b)
      .map(([, item]) => item);

  const tunesByLength = new Map();
  for (const tune of shuffle(tunes)) {
    tunesByLength.set(tune.bars, [...(tunesByLength.get(tune.bars) || []), tune]);
  }
  if (!tunesByLength.size) return null;
  const lengths = [...tunesByLength.keys()].sort((a, b) => a - b);
  const minTunes = barCount >= LONG_FIGURE ? 2 : 1;

  let best = null;
  let attempts = 0;
  const steps = [];
  const countUsed = (bars) => steps.filter((step) => step.bars === bars).length;

  /** Ajoute des morceaux jusqu'à tomber juste. Rend `true` quand il n'y a plus à chercher. */
  function search(remaining) {
    if (attempts++ > MAX_ATTEMPTS) return true;
    if (steps.length >= minTunes) {
      const gap = Math.abs(remaining);
      if (!best || gap < best.gap) best = { gap, steps: [...steps] };
      if (!remaining) return true;
    }
    if (steps.length >= MAX_TUNES) return false;
    for (const bars of shuffle(lengths)) {
      if (countUsed(bars) >= tunesByLength.get(bars).length) continue;
      for (const times of [...shuffle(USUAL_REPEATS), ...OTHER_REPEATS]) {
        if (bars * times > remaining + MAX_OVERRUN) continue;
        steps.push({ bars, times });
        if (search(remaining - bars * times)) return true;
        steps.pop();
      }
    }
    return false;
  }
  search(barCount);
  if (!best) return null;

  const items = best.steps.map(({ bars, times }) => ({
    id: tunesByLength.get(bars).shift().id,
    k: times,
  }));
  return { items, gap: best.gap };
}
