/** Types d'accords proposés dans l'éditeur, et leurs noms. */
import { areSymbolsShown } from "../../../shared/chord-notation.js";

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

/** Boutons sous les accords : `symbol` si les accords s'écrivent avec des symboles (Δ, ø…). */
const QUICK_TYPES = [
  { type: "m", title: "mineur" },
  { type: "7", title: "septième (de dominante)" },
  { type: "m7", title: "mineur septième" },
  { type: "maj7", symbol: "Δ7", title: "septième majeure" },
  { type: "dim", symbol: "°", title: "diminué" },
  { type: "m7b5", symbol: "ø7", text: "m7♭5", title: "demi-diminué" },
  { type: "sus2", title: "sus2" },
  { type: "sus4", title: "sus4" },
  { type: "6", title: "sixte" },
  { type: "aug", symbol: "+", title: "augmenté" },
];

export const listQuickTypes = () =>
  QUICK_TYPES.map(({ type, symbol, text, title }) => ({
    type,
    title,
    label: (areSymbolsShown() && symbol) || text || type,
  }));

export const NOTES = "C C# Db D Eb E F F# Gb G Ab A Bb B".split(" ");
