/** Rythme dessiné sous une tablature seule : hampes, points, crochets et ligatures. Calculs seuls. */

/** Durées en rondes : 1 = ronde, 0.5 = blanche, 0.25 = noire, 0.125 = croche. */
const WHOLE = 0.99;
const HALF = 0.49;
const QUARTER = 0.24;
const SIXTEENTH = 0.07;
const DOTTED = [0.75, 0.375, 0.1875, 0.09375];
const PRECISION = 0.001;

const BEAM_GAP = 3.5;
const SHORT_BEAM = 5;
const HALF_NOTE_STEM = 6;

const isSixteenth = (note) => note.duration <= SIXTEENTH;

function countBeams({ duration }) {
  if (duration <= SIXTEENTH) return 2;
  return duration < QUARTER ? 1 : 0;
}

/**
 * `notes` : `[{ x, duration, group }]` ; les notes d'un même groupe sont reliées, `-1` sans groupe.
 * Rend `{ stems, beams, dots }` : chemins SVG et points `{ x, y }`, entre `top` et `bottom`.
 */
export function describeRhythm(notes, { top, bottom }) {
  const signs = { stems: [], beams: [], dots: [] };
  notes.forEach((note, index) => {
    if (note.duration >= WHOLE) return;
    const { x, duration, group } = note;
    signs.stems.push(`M${x} ${top}V${duration >= HALF ? top + HALF_NOTE_STEM : bottom}`);
    if (DOTTED.some((dotted) => Math.abs(duration - dotted) < PRECISION)) {
      signs.dots.push({ x: x + 3.5, y: bottom - 2 });
    }
    const beamCount = countBeams(note);
    if (!beamCount) return;
    const isTogether = (other) => group >= 0 && other?.group === group;
    const previous = isTogether(notes[index - 1]) ? notes[index - 1] : null;
    const next = isTogether(notes[index + 1]) ? notes[index + 1] : null;
    if (previous || next) signs.beams.push(...linkNotes(note, previous, next, bottom));
    else signs.stems.push(...drawFlags(x, beamCount, bottom));
  });
  return signs;
}

function drawFlags(x, count, bottom) {
  return Array.from({ length: count }, (_, index) => `M${x} ${bottom - index * BEAM_GAP}l4 -4`);
}

/** La deuxième barre d'une double croche isolée est courte, tournée vers sa voisine. */
function linkNotes(note, previous, next, bottom) {
  const { x } = note;
  const second = bottom - BEAM_GAP;
  const beams = next ? [`M${x} ${bottom}H${next.x}`] : [];
  if (!isSixteenth(note)) return beams;
  if (next && isSixteenth(next)) beams.push(`M${x} ${second}H${next.x}`);
  else if (!(previous && isSixteenth(previous))) {
    beams.push(`M${x} ${second}h${next ? SHORT_BEAM : -SHORT_BEAM}`);
  }
  return beams;
}
