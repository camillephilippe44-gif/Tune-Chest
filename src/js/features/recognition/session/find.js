/**
 * Reconnaît un morceau joué par une ou plusieurs personnes.
 *
 * D'après la méthode de TunePal (Bryan Duggan, code publié sous licence MIT) : octaves
 * confondues, découpe en croches, recherche n'importe où dans le morceau ; mais chaque croche
 * garde les douze notes, plus ou moins vraisemblables, pour les sons mélangés.
 */
import { parseKey, toNote } from "../../../shared/music/keys.js";
import { pause } from "../pause.js";
import { halveChroma, measureChroma } from "./chroma.js";
import { compareClosely, rankVersions } from "./compare.js";
import { findEighths } from "./eighths.js";
import { rateNotes } from "./likelihood.js";

const FEWEST_EIGHTHS = 24;
/** Avance d'un morceau sur les autres au-dessous de laquelle on cherche encore. */
const SURE_LEAD = 0.3;
/** Versions examinées de près : dans la tonalité écrite, puis dans les autres. */
const CLOSE_LOOKS = 300;
const CLOSE_LOOKS_TRANSPOSED = 60;
const TRANSPOSED_PENALTY = 0.06;
const SLOW_HYPOTHESES = 2;
const MAX_RESULTS = 10;
/** Rangs des morceaux qui servent à mesurer le niveau du hasard. */
const CHANCE_FROM = 8;
const CHANCE_TO = 30;
const USUAL_CHANCE = 0.85;

/**
 * `samples` à 16 000 Hz ; `loadBase(onProgress)` rend les morceaux préparés (tune-base.js).
 * `isSlow` : la personne joue seule, peut-être lentement.
 * Rend `[{ t: morceau, pct, shift }]` ; `pct` : 50 % et plus est fiable.
 */
export async function findTunes(samples, loadBase, options = {}, onProgress = () => {}) {
  const { rhythm, key, isSlow = false } = options;
  const report = (from, size, message) => (part) => onProgress(from + part * size, message);
  const chroma = await measureChroma(samples, report(0, 0.15, "Analyse des notes…"));
  const hypotheses = listHypotheses(chroma);
  const base = await loadBase(report(0.15, 0.25, "Préparation de la base…"));
  if (!hypotheses.length || !base.all.versions.length) return [];

  const { size } = base.tunes;
  const message = `Comparaison avec ${size} morceaux…`;
  const search = createSearch(base, { rhythm, key: key ? parseKey(key) : null });
  const [first, second] = hypotheses;

  onProgress(0.45, message);
  await search.compare(first, 0);
  if (second && !search.isSure()) {
    onProgress(0.65, message);
    await search.compare(second, 0);
  }

  // Jeu lent : on réécoute deux fois plus vite.
  const needsFaster = isSlow && !search.isSure();
  const faster = needsFaster ? listHypotheses(halveChroma(chroma)).slice(0, SLOW_HYPOTHESES) : [];
  for (const hypothesis of faster) {
    if (search.isSure()) break;
    onProgress(0.72, message);
    await search.compare(hypothesis, 0, { isFaster: true });
  }

  if (!search.isSure()) {
    for (let shift = 1; shift < 12; shift++) {
      onProgress(0.8 + shift * 0.018, message);
      await search.compare(first, shift);
      if (faster.length) await search.compare(faster[0], shift, { isFaster: true });
    }
  }
  onProgress(1);
  return search.getResults();
}

const listHypotheses = (chroma) =>
  findEighths(chroma)
    .filter(({ times }) => times.length > FEWEST_EIGHTHS)
    .map(({ times }) => rateNotes(chroma, times));

function createSearch(base, { rhythm, key }) {
  /** Meilleur score de chaque morceau, au tempo entendu puis deux fois plus vite. */
  const best = { normal: new Map(), faster: new Map() };

  const isPossible = ({ id, tonic }, shift) => {
    const tuneRhythm = String(base.tunes.get(id).rhythm || "").toLowerCase();
    if (rhythm && tuneRhythm !== rhythm) return false;
    return !key || tonic < 0 || (tonic + shift) % 12 === key.note;
  };

  async function compare(heard, shift, { isFaster = false } = {}) {
    const { versions, ...index } = shift ? base.popular : base.all;
    const scores = await rankVersions(heard, index, shift);
    const ranks = versions.map((version, i) => ({
      version,
      score: Math.fround(scores[i] + version.popularity),
    }));
    const closest = ranks
      .filter(({ version }) => isPossible(version, shift))
      .sort((a, b) => b.score - a.score)
      .slice(0, shift ? CLOSE_LOOKS_TRANSPOSED : CLOSE_LOOKS);
    for (const { version } of closest) {
      const penalty = shift && !key ? TRANSPOSED_PENALTY : 0;
      const score = compareClosely(heard, version.notes, shift) + version.popularity - penalty;
      keepBest(best[isFaster ? "faster" : "normal"], version, score, shift);
    }
    await pause();
  }

  function rank() {
    const normal = rateLeads(best.normal);
    const faster = rateLeads(best.faster);
    const isFasterBetter = faster[0] && (!normal[0] || faster[0].lead > normal[0].lead);
    return isFasterBetter ? faster : normal;
  }

  return {
    compare,
    isSure: () => rank()[0]?.lead >= SURE_LEAD,
    getResults: () =>
      rank()
        .slice(0, MAX_RESULTS)
        .map(({ id, tonic, lead }) => {
          const tune = base.tunes.get(id);
          const pct = 100 * (1 - Math.exp(-Math.max(0, lead) / 0.2));
          return { t: tune, pct, shift: getShift(tune.key, tonic) };
        }),
  };
}

function keepBest(scores, { id, tonic }, score, shift) {
  const known = scores.get(id);
  if (known && score <= known.score) return;
  scores.set(id, { id, score, tonic: tonic < 0 ? -1 : (tonic + shift) % 12 });
}

/** Avance de chaque morceau sur des morceaux qui ressemblent au son par hasard. */
function rateLeads(scores) {
  const ranked = [...scores.values()].sort((a, b) => b.score - a.score);
  const others = ranked.slice(CHANCE_FROM, CHANCE_TO);
  const sum = others.reduce((total, { score }) => total + score, 0);
  const chance = others.length > 5 ? sum / others.length : USUAL_CHANCE;
  return ranked.map((result) => ({ ...result, lead: result.score - chance }));
}

/** Demi-tons entre la version affichée et ce qui a été joué ; négatif : joué plus haut. */
function getShift(key, heardTonic) {
  const written = parseKey(key);
  if (!written || heardTonic < 0) return 0;
  const higher = toNote(heardTonic - written.note);
  return higher > 6 ? 12 - higher : 0 - higher;
}
