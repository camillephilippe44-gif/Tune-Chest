/**
 * Places des accords dans une mesure, pour les deux éditeurs de grille.
 * Une mesure est une liste de temps : `["D", "%", "G", "A"]`.
 * `%` prolonge l'accord d'avant (ou répète la mesure d'avant), `""` est une case à remplir.
 * Une « part » est la place d'un accord dans la mesure. Aucun accès à l'écran.
 */
export const CONTINUES = "%";
export const SILENCE = "NC";

/** Découpages proposés. `beats` : numéro de l'accord joué à chaque temps. */
export const SPLITS = [
  { shape: "1", beats: [0] },
  { shape: "1/2,1/2", beats: [0, 1] },
  { shape: "3/4,1/4", beats: [0, "%", "%", 1] },
  { shape: "1/4,3/4", beats: [0, 1, "%", "%"] },
  { shape: "1/2,1/4,1/4", beats: [0, "%", 1, 2] },
  { shape: "1/4,1/4,1/2", beats: [0, 1, 2, "%"] },
  { shape: "1/4,1/2,1/4", beats: [0, 1, "%", 2] },
  { shape: "1/4,1/4,1/4,1/4", beats: [0, 1, 2, 3] },
  { shape: "2/3,1/3", beats: [0, "%", 1] },
  { shape: "1/3,2/3", beats: [0, 1, "%"] },
  { shape: "1/3,1/3,1/3", beats: [0, 1, 2] },
];
/** Découpages proposés pour tout un bloc de mesures. */
export const BLOCK_SPLITS = SPLITS.filter(({ shape }) =>
  ["1", "1/2,1/2", "1/4,1/4,1/4,1/4"].includes(shape),
);
const USUAL_BEATS = { 1: [0], 2: [0, 1], 3: [0, "%", 1, 2], 4: [0, 1, 2, 3] };
const CHORD = /^([A-G][#b]?)([^/<>^_!=~&{]*)(?:\/([A-G][#b]?))?((?:[<>^_!=~&]|\{[0-9a-f]{6}\})*)$/;

/** Accords d'une mesure et leur durée : `[{ chord, length, index }]`. */
export function listParts(bar) {
  const parts = [];
  (bar.length ? bar : [""]).forEach((chord, index) => {
    if (chord === CONTINUES && parts.length) parts[parts.length - 1].length++;
    else parts.push({ chord, length: 1, index });
  });
  return parts;
}

export const isChord = (chord) => Boolean(chord) && chord !== CONTINUES;
export const isPlayedChord = (chord) => isChord(chord) && chord !== SILENCE;

/** Place, dans la liste des temps, de l'accord d'une part. */
export function getBeatIndex(bar, part) {
  const parts = listParts(bar);
  return (parts[part] || parts[0]).index;
}

/** Part qui contient ce temps. */
export const getPartAt = (bar, beatIndex) =>
  Math.max(0, listParts(bar).filter(({ index }) => index <= beatIndex).length - 1);

/**
 * Part à remplir après l'accord écrit à ce temps : la prochaine vide, sinon la première vide, sinon
 * la suivante. -1 : la mesure est remplie jusqu'au bout.
 */
export function findNextPart(bar, beatIndex) {
  const parts = listParts(bar);
  const isEmpty = ({ chord }) => !chord;
  const nextEmpty = parts.findIndex((part) => isEmpty(part) && part.index > beatIndex);
  if (nextEmpty >= 0) return nextEmpty;
  const firstEmpty = parts.findIndex(isEmpty);
  return firstEmpty >= 0 ? firstEmpty : parts.findIndex(({ index }) => index > beatIndex);
}

/** Première part vide, sinon la première. */
export const findFirstEmptyPart = (bar) =>
  Math.max(
    0,
    listParts(bar).findIndex(({ chord }) => !chord),
  );

const clean = (bar) => (bar.length > 1 || bar[0] ? bar : []);

export function setChord(bar, part, chord) {
  const next = bar.length ? [...bar] : [""];
  next[getBeatIndex(bar, part)] = chord;
  return clean(next);
}

/** Découpe la mesure en gardant ses accords. Rend aussi la part à remplir et la dernière écrite. */
export function splitBar(bar, beats) {
  const chords = listParts(bar)
    .map(({ chord }) => chord)
    .filter(isChord);
  const partCount = Math.max(...beats.filter((beat) => beat !== CONTINUES)) + 1;
  return {
    bar: partCount === 1 ? chords.slice(0, 1) : placeChords(beats, chords),
    part: Math.min(chords.length, partCount - 1),
    lastPart: chords.length ? Math.min(chords.length, partCount) - 1 : null,
  };
}

/** Efface l'accord choisi, sinon le dernier écrit ; s'il n'y en a plus, vide la mesure. */
export function eraseChord(bar, part, lastPart) {
  const erasedPart = bar[getBeatIndex(bar, part)] || lastPart == null ? part : lastPart;
  const index = getBeatIndex(bar, erasedPart);
  if (!bar[index] && listParts(bar).every(({ chord }) => !chord)) return { bar: [], part: 0 };
  const next = [...bar];
  next[index] = "";
  return { bar: next.length === 1 ? [] : next, part: erasedPart };
}

/** Remplit une mesure ; son découpage est gardé s'il a le bon nombre de places. */
export function fillBar(bar, shape, chords) {
  const kept = listParts(bar).length === chords.length;
  const split = kept && SPLITS.find((other) => other.shape === shape);
  return placeChords(split ? split.beats : USUAL_BEATS[chords.length], chords);
}

/** Accords tapés : ils prennent les places d'un découpage choisi mais encore vide. */
export function typeIntoBar(bar, chords) {
  const isUnfilled = !bar.some(isChord);
  const hasRoom = listParts(bar).length === chords.length && !chords.includes(CONTINUES);
  if (!isUnfilled || !hasRoom || bar.length < 2) return chords;
  let next = 0;
  return bar.map((beat) => (beat === CONTINUES ? CONTINUES : chords[next++]));
}

const placeChords = (beats, chords) =>
  beats.map((beat) => (beat === CONTINUES ? CONTINUES : chords[beat] || ""));

/** `D7/F#` → `{ root: "D", quality: "7", bass: "F#", timing }` ; `null` si ce n'est pas un accord. */
export function readChord(chord) {
  const match = CHORD.exec(chord);
  if (!match) return null;
  const [, root, quality, bass, timing] = match;
  return { root, quality, bass, timing };
}
export const writeChordName = ({ root, quality, bass }) =>
  root + quality + (bass && bass !== root ? `/${bass}` : "");

/** Change la qualité ou la basse ; choisir la même une deuxième fois la retire. */
export const toggleQuality = (chord, quality) => ({
  ...chord,
  quality: chord.quality === quality ? "" : quality,
});
export const toggleBass = (chord, bass) => ({
  ...chord,
  bass: chord.bass === bass ? "" : bass,
});
/** Touche 7 du clavier : `Dm` devient `Dm7`, le reste devient `D7`. */
export const addSeventh = (chord) => ({
  ...chord,
  quality: /^m/.test(chord.quality) && chord.quality !== "maj7" ? "m7" : "7",
});
