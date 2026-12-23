/** Doigtés d'une position : quel doigt sur quelle corde, et où passe le barré. */

const INDEX_FINGER = 1;
export const THUMB = 5;
const FINGERS = [1, 2, 3, 4, THUMB];

const byFretThenString = (a, b) => a.fret - b.fret || a.string - b.string;

function listFrettedNotes(frets) {
  return frets.map((fret, string) => ({ fret, string })).filter(({ fret }) => fret > 0);
}

/**
 * Doigté le plus naturel : `{ fingers, barre }`.
 * `fingers` donne le doigt de chaque corde (0 : aucun) ; `barre` vaut `{ fret, from, to }` ou `null`.
 */
export function guessFingering(frets) {
  const fingers = frets.map(() => 0);
  const notes = listFrettedNotes(frets).sort(byFretThenString);
  if (!notes.length) return { fingers, barre: null };

  const lowestFret = notes[0].fret;
  const barre = findBarre(frets, notes, lowestFret);
  let lastFinger = 0;
  for (const { fret, string } of notes) {
    if (barre && fret === lowestFret) {
      fingers[string] = INDEX_FINGER;
      lastFinger = INDEX_FINGER;
    } else {
      const naturalFinger = Math.min(4, fret - lowestFret + 1);
      lastFinger = Math.min(4, Math.max(lastFinger + 1, naturalFinger));
      fingers[string] = lastFinger;
    }
  }
  return { fingers, barre };
}

/** L'index couche les cordes quand il manque des doigts, si aucune corde à vide ne sonne dessous. */
function findBarre(frets, notes, lowestFret) {
  const lowNotes = notes.filter(({ fret }) => fret === lowestFret);
  const otherCount = notes.length - lowNotes.length;
  if (lowNotes.length < 2 || otherCount > 3) return null;
  if (otherCount < 2 && lowNotes.length < 3) return null;

  const from = lowNotes[0].string;
  const isClear = frets.slice(from).every((fret) => fret < 0 || fret >= lowestFret);
  return isClear ? { fret: lowestFret, from, to: frets.lastIndexOf(lowestFret) } : null;
}

/** Lit un doigté écrit « 032010 ». Rend `null` s'il ne correspond pas à la position. */
export function parseFingering(frets, text) {
  if (!text || text.length !== frets.length) return null;
  const fingers = [...text].map(Number);
  return { fingers, barre: findWrittenBarre(frets, fingers) };
}

/** Un même doigt sur plusieurs cordes de la même case est un barré. */
function findWrittenBarre(frets, fingers) {
  for (const finger of FINGERS) {
    if (finger === THUMB) break;
    for (const { fret } of listFrettedNotes(frets)) {
      const strings = frets
        .map((_, string) => string)
        .filter((string) => frets[string] === fret && fingers[string] === finger);
      if (strings.length > 1) return { fret, from: strings[0], to: strings[strings.length - 1] };
    }
  }
  return null;
}

/** Donne un doigt à une corde et répartit les autres doigts, de la tête du manche vers le corps. */
export function reassignFinger(frets, string, finger) {
  const fingers = frets.map(() => 0);
  fingers[string] = finger;
  const others = listFrettedNotes(frets)
    .filter((note) => note.string !== string)
    .sort(byFretThenString);
  const available = FINGERS.filter((other) => other !== finger && other !== THUMB);

  const needsBarre = others.length > available.length && available[0] === INDEX_FINGER;
  if (needsBarre) {
    const lowestFret = others[0].fret;
    for (const note of others) if (note.fret === lowestFret) fingers[note.string] = INDEX_FINGER;
    assignInOrder(
      fingers,
      others.filter((note) => note.fret !== lowestFret),
      available.slice(1),
    );
  } else {
    assignInOrder(fingers, others, available);
  }
  return fingers;
}

/** Au-delà du dernier doigt libre, le même doigt sert encore. */
function assignInOrder(fingers, notes, available) {
  notes.forEach(({ string }, index) => {
    fingers[string] = available[Math.min(index, available.length - 1)];
  });
}
