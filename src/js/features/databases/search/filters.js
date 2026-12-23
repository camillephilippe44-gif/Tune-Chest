/** Filtres de la recherche : rythme, tonalité, et ceux que l'on ajoute. Gardés jusqu'à la fermeture. */
import { countScore, listModes, listTonics } from "../../../shared/legacy-grids.js";
import { listRhythms } from "../../../shared/legacy.js";
import { createOwnedFinder } from "../results/owned.js";

const SINGLE_REEL = "single reel";
const SINGLE_REEL_BARS = 16;
const MANY_PARTS = 4;
const NOT_OWNED = "no";
const DEFAULT_MODE = "maj";

const toOptions = (values) => values.map((value) => ({ value, label: value }));
/** `{ name, label, options }`. Les filtres suivants sont ajoutés par « ＋ Filtre ». */
const createMainFilters = () => [
  {
    name: "rhythm",
    label: "Rythme",
    options: [{ value: "", label: "Tous" }, ...toOptions([...listRhythms(), "three-two"])],
  },
  {
    name: "key",
    label: "Tonalité",
    options: [{ value: "", label: "Toutes" }, ...toOptions(listTonics())],
  },
];
const createExtraFilters = () => [
  {
    name: "mode",
    label: "Mode",
    options: [{ value: "", label: "Tous" }, ...toOptions(listModes())],
  },
  {
    name: "parts",
    label: "Parties",
    options: [
      { value: "", label: "Toutes" },
      ...toOptions(["1", "2", "3"]),
      { value: "4", label: "4 et +" },
    ],
  },
  {
    name: "bars",
    label: "Mesures",
    options: [{ value: "", label: "Toutes" }, ...toOptions(["16", "24", "32", "48", "64"])],
  },
  {
    name: "owned",
    label: "Mes morceaux",
    options: [
      { value: "", label: "Peu importe" },
      { value: NOT_OWNED, label: "Pas encore chez moi" },
      { value: "yes", label: "Déjà chez moi" },
    ],
  },
];

const values = {};
const added = new Set();

export const getFilter = (name) => values[name] || "";
export function setFilter(name, value) {
  values[name] = value;
}
export const hasFilters = () => Object.values(values).some(Boolean);
export function clearFilters() {
  for (const name of Object.keys(values)) values[name] = "";
}
export const addFilter = (name) => added.add(name);
export function removeFilter(name) {
  added.delete(name);
  setFilter(name, "");
}
/** `{ shown, addable }` ; `isRemovable` : ajouté par la personne. */
export function listFilters() {
  const extra = createExtraFilters();
  const chosen = extra.filter(({ name }) => added.has(name));
  return {
    shown: [...createMainFilters(), ...chosen.map((filter) => ({ ...filter, isRemovable: true }))],
    addable: extra.filter(({ name }) => !added.has(name)),
  };
}

/** Parties et mesures de chaque fiche, calculées une seule fois. */
const measures = new WeakMap();
function measure(record) {
  if (!measures.has(record)) measures.set(record, countScore(record.abc));
  return measures.get(record);
}

/** Vrai si une fiche passe les filtres, sauf celui de « Mes morceaux ». */
export function acceptsRecord(record) {
  const { rhythm, key, mode, parts, bars } = values;
  const [tonic, recordMode] = (record.key || "").split(" ");
  if (rhythm && !hasRhythm(record, rhythm)) return false;
  if (key && tonic !== key) return false;
  if (mode && (recordMode || DEFAULT_MODE) !== mode) return false;
  if (parts && Math.min(measure(record).parts, MANY_PARTS) !== Number(parts)) return false;
  return !bars || measure(record).bars === Number(bars);
}

/** The Session appelle « reel » les reels de 16 mesures, que l'appli nomme « single reel ». */
function hasRhythm(record, wanted) {
  const rhythm = (record.rhythm || "").toLowerCase();
  if (rhythm !== "reel") return rhythm === wanted;
  const isSingle = measure(record).bars === SINGLE_REEL_BARS;
  return wanted === (isSingle ? SINGLE_REEL : "reel");
}

export function keepOwned(records) {
  const { owned } = values;
  if (!owned) return records;
  const findOwned = createOwnedFinder();
  return records.filter((record) => Boolean(findOwned(record)) === (owned !== NOT_OWNED));
}
