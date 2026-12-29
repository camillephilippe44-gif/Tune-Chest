/**
 * Choix de la tonalité : les plus courantes dans une liste, et toutes les autres derrière « Autre
 * tonalité… », par note de départ et par mode.
 */
import { addOptions, selectValue } from "../../shared/dom.js";
import { listTonics, parseKey } from "../../shared/music/keys.js";
import { UNKNOWN } from "./state.js";

const USUAL_KEYS = [
  ...["D maj", "G maj", "A maj", "C maj", "F maj", "Bb maj", "E maj"],
  ...["E min", "A min", "B min", "D min", "G min"],
  ...["E dor", "A dor", "D dor", "G dor"],
  ...["A mix", "D mix", "G mix"],
];
const OTHER = "other";
const MODES = [
  { value: "maj", label: "majeur" },
  { value: "min", label: "mineur" },
  { value: "dor", label: "dorien" },
  { value: "mix", label: "mixolydien" },
  { value: "lyd", label: "lydien" },
  { value: "phr", label: "phrygien" },
  { value: "loc", label: "locrien" },
];
const toOption = (value) => ({ value, label: value });

/** `current` : « B maj », « ? » ou vide ; `onChange(key)` : vide tant que la note manque. */
export function mountKeyChoice({ key, otherKey, tonic, mode }, current, onChange) {
  addOptions(key, [...USUAL_KEYS.map(toOption), { value: OTHER, label: "Autre tonalité…" }]);
  addOptions(mode, MODES);
  const isOther = Boolean(current) && current !== UNKNOWN && !USUAL_KEYS.includes(current);
  const [currentTonic, currentMode] = isOther ? current.split(" ") : ["", MODES[0].value];
  selectValue(key, isOther ? OTHER : current);
  selectValue(mode, currentMode);
  fillTonics(tonic, currentMode, currentTonic);
  otherKey.hidden = !isOther;

  const readOther = () => (tonic.value ? `${tonic.value} ${mode.value}` : "");
  key.addEventListener("change", () => {
    otherKey.hidden = key.value !== OTHER;
    onChange(key.value === OTHER ? readOther() : key.value);
  });
  tonic.addEventListener("change", () => onChange(readOther()));
  mode.addEventListener("change", () => {
    fillTonics(tonic, mode.value, tonic.value);
    onChange(readOther());
  });
}

/** Notes de départ du mode. Celle déjà choisie reste, au besoin sous son autre nom (D♯ → E♭). */
function fillTonics(select, mode, chosen) {
  const names = listTonics(mode);
  const isSameNote = (name) => parseKey(name).note === parseKey(chosen)?.note;
  const kept = names.includes(chosen) ? chosen : names.find(isSameNote);
  select.length = 1;
  addOptions(select, names.map(toOption));
  select.value = kept || "";
}
