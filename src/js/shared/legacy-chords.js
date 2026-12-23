/**
 * Pont vers la théorie des accords (js/core/chords.js, js/core/grid-model.js, data/dgdb.js).
 *
 * Une position s'écrit `frets` : la case de chaque corde, de la plus grave à la plus aiguë ;
 * 0 pour une corde à vide, -1 pour une corde étouffée. Une note est un nombre de 0 (Do) à 11 (Si).
 */
/* global DGT, DGQ, DGQG, DGQS, DGDB, DGFGDB, dgNN, dgParse, dgName, dgVoicings, dgStr, dgArr, dgHabPick,
   chSh, chMk, chStarts, transChord, PCI, keyParse, keyFifths, spellMap */
/* global CHPREF:writable */

/** Réglages d'accordage : `std`, `dad`, `man`, `bzke`, `bzk`, `bzka`. */
export const isInstrument = (id) => Boolean(DGT[id]);
export const getInstrumentName = (id) => DGT[id].l;
/** Notes des cordes à vide, en numéros MIDI. */
export const getOpenStrings = (id) => DGT[id].s;

/** Types d'accords, du plus simple au plus rare. */
export const CHORD_TYPES = DGQ.map(([id, intervals, optional, label, group]) => ({
  id,
  intervals,
  optional,
  label,
  group,
  complexity: DGQS[id],
}));
export const CHORD_TYPE_GROUPS = DGQG;

/** Nom d'une note. `accidental` : `#`, `b`, ou rien pour l'orthographe courante (Eb, F#…). */
export const nameNote = (note, accidental) => dgNN(note, accidental);

/** Lit un nom d'accord : `{ root, type, bass, intervals }`, ou `null` s'il n'est pas reconnu. */
export function parseChord(name) {
  const chord = dgParse(name);
  return chord && { root: chord.r, type: chord.q, bass: chord.b, intervals: chord.iv };
}
/** Nom qui convient le mieux à une position. */
export const nameChord = (frets, instrument, accidental) => dgName(frets, instrument, accidental);
/** Toutes les positions connues d'un accord, de la plus courante à la plus rare. */
export const listPositions = (name, instrument) => dgVoicings(name, instrument);
/** Nom écrit en notes anglaises → numéro de note. */
export const getNoteNumber = (name) => PCI[name];
/** Notes altérées à la clé d'une tonalité ABC (« Dmix ») : `{ F: 1 }` pour un fa dièse. */
export function readKeySignature(key) {
  const fifths = keyFifths(keyParse(key) || { pc: 0, sh: 0 });
  const signature = {};
  for (const [note, letter] of Object.entries(spellMap(fifths))) {
    const difference = (note - PCI[letter] + 12) % 12;
    if (difference === 1) signature[letter] = 1;
    if (difference === 11) signature[letter] = -1;
  }
  return signature;
}
/** `spelling` : `f` pour des bémols, `s` pour des dièses, rien pour l'orthographe courante. */
export const transposeChord = (name, semitones, spelling = null) =>
  withSpelling(spelling, () => transChord(name, semitones));

/** Impose bémols ou dièses à tout ce que `draw` transpose. */
export function withSpelling(spelling, draw) {
  const previous = CHPREF;
  CHPREF = spelling;
  try {
    return draw();
  } finally {
    CHPREF = previous;
  }
}
/** Comme `withSpelling`, le temps de l'affichage en cours (js/features/free-sheet/). */
export function preferSpelling(spelling) {
  CHPREF = spelling;
  setTimeout(() => (CHPREF = null));
}
/** Transpose avec l'orthographe en cours, choisie par `withSpelling` ou `preferSpelling`. */
export const shiftChord = (name, semitones) => transChord(name, semitones);
/** Accord écrit dans une grille, sans ses signes de décalage. */
export const stripChordTiming = (chord) => chSh(chord).c;

/** Position écrite en texte, comme « x32010 ». */
export const writeFrets = (frets) => dgStr(frets);
/** Rend `null` si le texte n'a pas le bon nombre de cordes. */
export const readFrets = (text, stringCount) => dgArr(text, stringCount);

/** Position la plus utilisée par la personne pour cet accord, ou `null`. */
export const getUsualPosition = (name) => dgHabPick(name);

/** Doigtés du dictionnaire d'accords de guitare : `{ "x32010": "032010" }`. */
export function getKnownFingerings() {
  for (const { frets, fingers } of listDictionaryPositions()) {
    const position = fingers && dgArr(frets, 6);
    if (position) DGFGDB[dgStr(position)] ??= fingers;
  }
  return DGFGDB;
}

function listDictionaryPositions() {
  return Object.values(DGDB)
    .flat()
    .filter(Boolean)
    .flatMap((positions) => positions.split("/"))
    .map((position) => {
      const [frets, fingers] = position.split(":");
      return { frets, fingers };
    });
}

/** Lit un accord décalé, comme `G>` : `{ name: "G", eighths: 1, beats: 0 }`. */
export function readChordTiming(chord) {
  const { c: name, sh: eighths, ant: beats } = chSh(chord);
  return { name, eighths, beats };
}
export const writeChordTiming = (name, eighths, beats) => chMk(name, eighths, beats);
/** Croche où commence chaque accord d'une mesure ; `length` : durée de la mesure, en rondes. */
export const listChordStarts = (bar, length) => chStarts(bar, length);
