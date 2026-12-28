/** Types d'accords proposés dans l'éditeur, et leurs noms. */
import { formatChord } from "../../../shared/chord-notation.js";

export const CHORD_TYPES = [
  { value: "", label: "majeur" },
  { value: "m", label: "mineur" },
  { value: "7", label: "7" },
  { value: "maj7", label: "maj7" },
  { value: "m7", label: "m7" },
  { value: "6", label: "6" },
  { value: "9", label: "9" },
  { value: "dim", label: "diminué (dim)" },
  { value: "m7b5", label: "demi-diminué (m7♭5)" },
  { value: "aug", label: "augmenté" },
  { value: "sus4", label: "sus4" },
  { value: "sus2", label: "sus2" },
];

/** Boutons sous les accords, écrits comme dans la grille (Δ, −…). */
const QUICK_TYPES = [
  { type: "m", title: "mineur" },
  { type: "7", title: "septième (de dominante)" },
  { type: "m7", title: "mineur septième" },
  { type: "maj7", title: "septième majeure" },
  { type: "dim", title: "diminué" },
  { type: "m7b5", title: "demi-diminué" },
  { type: "sus2", title: "sus2" },
  { type: "sus4", title: "sus4" },
  { type: "6", title: "sixte" },
  { type: "aug", title: "augmenté" },
];

export const listQuickTypes = () =>
  QUICK_TYPES.map(({ type, title }) => ({ type, title, label: formatType(type) }));
const formatType = (type) => formatChord(`C${type}`).slice(1).replace("b5", "♭5");

export const NOTES = "C C# Db D Eb E F F# Gb G Ab A Bb B".split(" ");
