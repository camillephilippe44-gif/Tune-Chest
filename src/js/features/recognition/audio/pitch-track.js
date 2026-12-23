/**
 * Hauteur jouée, toutes les 12 ms (méthode YIN) : on cherche le décalage pour lequel le son
 * ressemble le plus à lui-même. Boucles simples et tableaux typés : ce calcul est long.
 */
import { pause } from "../pause.js";
import { ANALYSIS_RATE } from "./decode.js";

const WINDOW = 512;
const HOP = 192;
/** Décalages essayés, en échantillons : de 1 450 Hz à 130 Hz. */
const SHORTEST_LAG = 11;
const LONGEST_LAG = 123;
const SILENCE = 1e-3;
const PAUSE_EVERY = 60;

/** Différence acceptée : la première assez petite, sinon la plus petite. Plus sévère à plusieurs. */
const SOLO_LIMITS = { first: 0.15, smallest: 0.22 };
const SESSION_LIMITS = { first: 0.1, smallest: 0.16 };

/**
 * Rend `{ frequencies, levels, step }` : hauteur en hertz (0 si rien n'est net) et volume de
 * chaque instant, `step` secondes entre deux instants.
 */
export async function trackPitch(samples, { isSession = false, onProgress = () => {} } = {}) {
  const limits = isSession ? SESSION_LIMITS : SOLO_LIMITS;
  const count = Math.max(0, Math.floor((samples.length - WINDOW - LONGEST_LAG) / HOP));
  const frequencies = new Float32Array(count);
  const levels = new Float32Array(count);
  const differences = new Float32Array(LONGEST_LAG + 1);

  for (let frame = 0; frame < count; frame++) {
    const start = frame * HOP;
    levels[frame] = measureLevel(samples, start);
    if (levels[frame] >= SILENCE) {
      compareWithItself(samples, start, differences);
      const lag = findLag(differences, limits);
      if (lag > 0) frequencies[frame] = ANALYSIS_RATE / refineLag(differences, lag);
    }
    if (frame % PAUSE_EVERY === 0) {
      onProgress(frame / count);
      await pause();
    }
  }
  return { frequencies, levels, step: HOP / ANALYSIS_RATE };
}

function measureLevel(samples, start) {
  let energy = 0;
  for (let i = 0; i < WINDOW; i++) energy += samples[start + i] * samples[start + i];
  return Math.sqrt(energy / WINDOW);
}

/** Remplit `differences` : écart du son avec lui-même, décalé, divisé par l'écart moyen. */
function compareWithItself(samples, start, differences) {
  let total = 0;
  differences[0] = 1;
  for (let lag = 1; lag <= LONGEST_LAG; lag++) {
    let sum = 0;
    for (let i = start; i < start + WINDOW; i++) {
      const difference = samples[i] - samples[i + lag];
      sum += difference * difference;
    }
    // Arrondi comme dans un tableau de nombres simples.
    const rounded = Math.fround(sum);
    total += rounded;
    differences[lag] = total > 0 ? (rounded * lag) / total : 1;
  }
}

function findLag(differences, limits) {
  for (let lag = SHORTEST_LAG; lag < LONGEST_LAG; lag++) {
    if (differences[lag] >= limits.first) continue;
    while (lag + 1 < LONGEST_LAG && differences[lag + 1] < differences[lag]) lag++;
    return lag;
  }
  let smallest = SHORTEST_LAG;
  for (let lag = SHORTEST_LAG; lag <= LONGEST_LAG; lag++) {
    if (differences[lag] < differences[smallest]) smallest = lag;
  }
  return differences[smallest] < limits.smallest ? smallest : -1;
}

/** Creux de la parabole qui passe par les trois points voisins : plus fin qu'un échantillon. */
function refineLag(differences, lag) {
  const before = differences[lag - 1];
  const here = differences[lag];
  const after = differences[Math.min(LONGEST_LAG, lag + 1)];
  const curve = before - 2 * here + after;
  return lag + (curve ? (0.5 * (before - after)) / curve : 0);
}
