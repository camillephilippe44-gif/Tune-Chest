/** Types d'accords à toucher, dans le même ordre dans les deux éditeurs de grille. */
import { formatChord } from "../chord-notation.js";

const QUALITIES = [
  { type: "m", title: "mineur" },
  { type: "7", title: "septième (de dominante)" },
  { type: "m7", title: "mineur septième" },
  { type: "maj7", title: "septième majeure" },
  { type: "sus4", title: "sus4" },
  { type: "sus2", title: "sus2" },
  { type: "6", title: "sixte" },
  { type: "m6", title: "mineur sixte" },
  { type: "9", title: "neuvième" },
  { type: "add9", title: "neuvième ajoutée" },
  { type: "dim", title: "diminué" },
  { type: "m7b5", title: "demi-diminué" },
  { type: "aug", title: "augmenté" },
  { type: "5", title: "sans tierce" },
];

/** Écrits comme dans la grille (Δ, −…). */
const formatType = (type) => formatChord(`C${type}`).slice(1).replace("b5", "♭5");

export const listChordQualities = () =>
  QUALITIES.map(({ type, title }) => ({ type, title, label: formatType(type) }));
