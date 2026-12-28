/**
 * Découpage d'une session : passages joués, fenêtres à reconnaître, puis pistes (un même morceau
 * reconnu plusieurs fois de suite). Calcul pur, testé par tests/unit/recorder.test.mjs.
 */
const LOUD_RANK = 0.9;
const LOUD_SHARE = 0.18;
/** Très bas : certains téléphones captent la musique très faiblement. */
const LOWEST_THRESHOLD = 0.0012;
/** Silence toléré dans un passage, et durée d'un passage : en secondes. */
const LONGEST_GAP = 5;
const SHORTEST_PASSAGE = 20;

const WINDOW_LEAD = 4;
const WINDOW_LENGTH = 30;
const SHORTEST_WINDOW = 20;
const WINDOW_STEP = 35;

const SURE_PERCENT = 50;
const MAX_CANDIDATES = 4;
export const UNKNOWN = "?";

/** `levels` : volume de chaque seconde. Rend les passages joués : `[[début, fin], …]`. */
export function findPassages(levels) {
  const sorted = [...levels].sort((a, b) => a - b);
  const loud = sorted[Math.floor(sorted.length * LOUD_RANK)] || 0;
  const threshold = Math.max(LOWEST_THRESHOLD, LOUD_SHARE * loud);
  const passages = [];
  levels.forEach((level, second) => {
    if (level <= threshold) return;
    const [current] = passages.slice(-1);
    if (current && second - current[1] <= LONGEST_GAP) current[1] = second + 1;
    else passages.push([second, second + 1]);
  });
  return passages.filter(([start, end]) => end - start >= SHORTEST_PASSAGE);
}

/** Fenêtres de 30 s à reconnaître : `{ s: numéro du passage, a: début, b: fin }`. */
export function createWindows(passages) {
  return passages.flatMap(([start, end], index) => {
    const windows = [];
    for (let from = start + WINDOW_LEAD; from + SHORTEST_WINDOW <= end; from += WINDOW_STEP) {
      windows.push({ s: index, a: from, b: Math.min(end, from + WINDOW_LENGTH) });
    }
    return windows.length ? windows : [{ s: index, a: start, b: end }];
  });
}

const isSure = ([best]) => Boolean(best) && best.p >= SURE_PERCENT;

/**
 * Pistes : `{ lab: morceau sûr ou « ? », a, b, c: propositions }`. Une proposition vaut
 * `{ k: clé du morceau, title, p: ressemblance en %, h: tonalité entendue }`.
 * `w.c` : propositions de chaque fenêtre.
 */
export function createTracks(passages, windows) {
  const tracks = [];
  passages.forEach(([start, end], index) => {
    let current = null;
    for (const { a, s, c: candidates } of windows) {
      if (s !== index || !candidates) continue;
      const label = isSure(candidates) ? candidates[0].k : UNKNOWN;
      if (current?.lab === label) {
        mergeCandidates(current.c, candidates);
        continue;
      }
      if (current) current.b = a;
      current = { lab: label, a: current ? a : start, b: end, c: [] };
      mergeCandidates(current.c, candidates);
      tracks.push(current);
    }
  });
  for (const track of tracks) {
    track.c.sort((x, y) => y.p - x.p);
    track.c = track.c.slice(0, MAX_CANDIDATES);
  }
  return tracks;
}

function mergeCandidates(target, candidates) {
  for (const candidate of candidates) {
    const known = target.find(({ k }) => k === candidate.k);
    if (!known) target.push({ ...candidate });
    else if (candidate.p > known.p) Object.assign(known, candidate);
  }
}

export const countRecognized = (tracks) => tracks.filter(({ lab }) => lab !== UNKNOWN).length;
