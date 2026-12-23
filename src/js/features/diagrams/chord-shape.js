/** Calculs de l'éditeur : déplacer une position sur le manche, et tous les noms qu'elle peut porter. */

export const LAST_FRET = 17;
/** Dernière case qui peut être en haut des cinq cases affichées. */
const LAST_FIRST_FRET = LAST_FRET - 4;
const OCTAVE = 12;
const DEGREES = ["1", "♭2", "2", "♭3", "3", "4", "♭5", "5", "♯5", "6", "♭7", "7"];

export const limitFirstFret = (fret) => Math.max(1, Math.min(LAST_FIRST_FRET, fret));

const getFretted = (frets) => frets.filter((fret) => fret > 0);

/** Première case à afficher pour voir toute la position ; `current` si aucun doigt n'est posé. */
export function fitFirstFret(frets, current) {
  const fretted = getFretted(frets);
  if (!fretted.length) return limitFirstFret(current);
  return Math.max(...fretted) <= 5 ? 1 : Math.min(LAST_FIRST_FRET, ...fretted);
}

/** Cordes qui bougent quand on déplace la position : avec le barré, les cordes à vide aussi. */
const getMovingFrets = (frets, makesBarre) =>
  makesBarre ? frets.filter((fret) => fret >= 0) : getFretted(frets);

/** Case de départ de la position, ou `null` si rien ne bougerait. */
export function getStartFret(frets, makesBarre) {
  const moving = getMovingFrets(frets, makesBarre);
  return moving.length ? Math.min(...moving) : null;
}

export function canMove(frets, shift, makesBarre) {
  const moving = getMovingFrets(frets, makesBarre);
  if (!moving.length) return false;
  const lowestAllowed = makesBarre ? 0 : 1;
  return shift < 0
    ? Math.min(...moving) + shift >= lowestAllowed
    : Math.max(...moving) + shift <= LAST_FRET;
}

export function moveFrets(frets, shift, makesBarre) {
  const staysOpen = (fret) => fret === 0 && !makesBarre;
  return frets.map((fret) => (fret < 0 || staysOpen(fret) ? fret : fret + shift));
}

/** Rôle de chaque corde dans l'accord : 1, ♭3, 5… */
export const listDegrees = (frets, openStrings, root) =>
  frets.map((fret, string) =>
    fret < 0 ? "" : DEGREES[(((openStrings[string] + fret - root) % OCTAVE) + OCTAVE) % OCTAVE],
  );

/**
 * Tous les noms possibles d'une position, du plus naturel au moins naturel (cinq au plus).
 * `chordTypes` : types d'accords ; `nameNote` écrit une note.
 */
export function listChordNames(frets, { openStrings, chordTypes, nameNote }) {
  const pitches = frets.flatMap((fret, string) => (fret < 0 ? [] : [openStrings[string] + fret]));
  if (pitches.length < 2) return [];
  const notes = [...new Set(pitches.map((pitch) => pitch % OCTAVE))];
  const bass = Math.min(...pitches) % OCTAVE;
  /* Mandoline et bouzouki n'ont que quatre cordes : la basse n'y change pas le nom. */
  const namesBass = openStrings.length !== 4;

  const names = notes.flatMap((root) => {
    const intervals = new Set(notes.map((note) => (note - root + OCTAVE) % OCTAVE));
    const isInverted = namesBass && root !== bass;
    return chordTypes.flatMap((type) => {
      const missing = countMissing(type, intervals);
      if (missing === null) return [];
      const rank = type.complexity + missing * 1.6 + (isInverted ? 3.2 : 0);
      const suffix = isInverted ? `/${nameNote(bass)}` : "";
      return [{ rank, name: nameNote(root) + type.id + suffix }];
    });
  });
  names.sort((a, b) => a.rank - b.rank);
  return [...new Set(names.map(({ name }) => name))].slice(0, 5);
}

/** Notes qui manquent pour ce type d'accord ; `null` si la position n'est pas de ce type. */
function countMissing({ intervals: expected, optional }, intervals) {
  if (![...intervals].every((interval) => expected.includes(interval))) return null;
  const missing = expected.filter((interval) => !intervals.has(interval));
  if (!missing.every((interval) => optional.includes(interval))) return null;
  const isTooBare = missing.length > 0 && expected.length - missing.length < 2;
  return isTooBare ? null : missing.length;
}

const NECK_AREAS = [
  { label: "Bas du manche (cases 0 à 4)", from: 0, to: 4 },
  { label: "Milieu du manche (cases 5 à 9)", from: 5, to: 9 },
  { label: "Haut du manche (case 10 et plus)", from: 10, to: LAST_FRET },
];

/** Range des positions par région du manche ; les régions vides sont omises. */
export function groupByNeckArea(positions) {
  const located = positions
    .map((frets) => ({ frets, lowest: getStartFret(frets, false) ?? 0 }))
    .sort((a, b) => a.lowest - b.lowest);
  return NECK_AREAS.map(({ label, from, to }) => ({
    label,
    positions: located
      .filter(({ lowest }) => lowest >= from && lowest <= to)
      .map(({ frets }) => frets),
  })).filter(({ positions: list }) => list.length);
}
