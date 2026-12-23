/** Notes, silences et petites notes d'une partition lue par abcjs, en MusicXML. */
import { tag } from "./xml.js";

/** Durée d'une noire dans le fichier. */
export const DIVISIONS = 480;
const STEPS = "CDEFGAB";
/** Demi-tons de chaque altération d'abcjs. */
export const ALTERATIONS = { sharp: 1, flat: -1, natural: 0, dblsharp: 2, dblflat: -2 };
const ACCIDENTAL_NAMES = {
  sharp: "sharp",
  flat: "flat",
  natural: "natural",
  dblsharp: "double-sharp",
  dblflat: "flat-flat",
};

const NOTE_TYPES = [
  [1, "whole"],
  [0.5, "half"],
  [0.25, "quarter"],
  [0.125, "eighth"],
  [0.0625, "16th"],
  [0.03125, "32nd"],
];
/** Durée multipliée par un point, puis par deux. */
const DOTS = [1, 1.5, 1.75];
const isSame = (a, b) => Math.abs(a - b) < 1e-6;

/** Durée en rondes → `{ type, dots }` ; une durée inhabituelle s'écrit comme une croche. */
export function describeDuration(duration) {
  for (const [length, type] of NOTE_TYPES) {
    const dots = DOTS.findIndex((factor) => isSame(duration, length * factor));
    if (dots >= 0) return { type, dots };
  }
  return { type: "eighth", dots: 0 };
}

export const getDivisions = (duration, factor) =>
  Math.max(1, Math.round((duration || 0) * 4 * DIVISIONS * factor));

/**
 * Altérations en cours : celles de la clé, et celles déjà écrites dans la mesure.
 * `accidentals` : `{ F: 1 }` pour un fa dièse à la clé ; `measure` : `{ F5: 0 }`.
 */
function readPitch({ pitch, accidental }, { keyAccidentals, measure }) {
  const step = STEPS[((pitch % 7) + 7) % 7];
  const octave = 4 + Math.floor(pitch / 7);
  const name = step + octave;
  const known = name in measure ? measure[name] : keyAccidentals[step] || 0;
  const alteration = accidental ? ALTERATIONS[accidental] || 0 : known;
  return { step, octave, name, alteration };
}

const writePitch = ({ step, octave, alteration }) =>
  tag(
    "pitch",
    {},
    tag("step", {}, step),
    alteration ? tag("alter", {}, alteration) : null,
    tag("octave", {}, octave),
  );

export const writeGraceNote = (note, alterations) =>
  tag(
    "note",
    {},
    tag("grace", { slash: "yes" }),
    writePitch(readPitch(note, alterations)),
    tag("type", {}, "16th"),
  );

const isTruthy = (part) => Boolean(part);

/**
 * Écrit un silence, ou une note et celles jouées avec elle.
 * `tuplet` : rien, ou `{ mark }`, `start` ou `stop` aux deux bouts d'un triolet.
 */
export function writeNotes(element, { divisions, tuplet, alterations }) {
  const { type, dots } = describeDuration(element.duration || 0.125);
  const duration = tag("duration", {}, divisions);
  const shape = [tag("type", {}, type), ...new Array(dots).fill(tag("dot"))];
  const ratio = tuplet
    ? tag("time-modification", {}, tag("actual-notes", {}, 3), tag("normal-notes", {}, 2))
    : null;
  const tupletMark = tuplet?.mark ? tag("tuplet", { type: tuplet.mark }) : null;
  const writeNotations = (...marks) => {
    const written = marks.filter(isTruthy);
    return written.length ? tag("notations", {}, ...written) : null;
  };

  if (element.rest) {
    return tag("note", {}, tag("rest"), duration, ...shape, ratio, writeNotations(tupletMark));
  }
  return (element.pitches || [])
    .map((note, index) => {
      const pitch = readPitch(note, alterations);
      if (note.accidental) alterations.measure[pitch.name] = pitch.alteration;
      const ties = [note.startTie && "start", note.endTie && "stop"].filter(isTruthy);
      const accidental = note.accidental && (ACCIDENTAL_NAMES[note.accidental] || "natural");
      return tag(
        "note",
        {},
        index ? tag("chord") : null,
        writePitch(pitch),
        duration,
        ...ties.map((side) => tag("tie", { type: side })),
        ...shape,
        accidental ? tag("accidental", {}, accidental) : null,
        ratio,
        writeNotations(
          ...ties.map((side) => tag("tied", { type: side })),
          index ? null : tupletMark,
        ),
      );
    })
    .join("");
}
