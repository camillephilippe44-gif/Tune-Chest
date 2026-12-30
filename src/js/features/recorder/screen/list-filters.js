/**
 * Quels enregistrements montrer, et dans quel ordre. Calcul pur, testé par
 * tests/unit/recorder-filters.test.mjs.
 */
import { normalizeTitle } from "../../../core/tunes/titles.js";
import { UNKNOWN } from "../recognition/segments.js";

const DAY = 864e5;
/** Choix « Sans contexte » ou « Sans lieu ». */
export const NONE = "__none";
export const NO_FILTERS = { text: "", context: "", place: "", period: "", device: "" };
/** Son présent sur cet appareil. */
export const HERE = "here";
export const RECENT = "recent";

const readPlace = ({ where }) => (where || "").trim();
/** Mois d'un enregistrement : « 2026-12 ». */
export function getMonth({ t: timestamp }) {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Morceaux validés ; sinon ceux que la reconnaissance propose avec certitude. */
export function listTitles({ links = [] }, scan) {
  if (links.length || scan?.ok) return links.map(({ title }) => title);
  const sure = (scan?.items || []).filter(({ lab }) => lab !== UNKNOWN);
  return sure.map(({ lab, c: candidates }) => candidates.find(({ k }) => k === lab)?.title);
}

/** Un test par filtre : `(enregistrement, valeur choisie, { now, scan })`. */
const TESTS = {
  text: (recording, text, { scan }) => {
    const { name, where, who, note, links = [] } = recording;
    const musicians = links.map((link) => link.who);
    const written = [name, where, who, note, ...musicians, ...listTitles(recording, scan)];
    const searched = normalizeTitle(written.filter(Boolean).join(" "));
    const words = normalizeTitle(text).split(" ");
    return words.every((word) => searched.includes(word));
  },
  context: ({ ctx }, wanted) => (wanted === NONE ? !ctx : ctx === wanted),
  place: (recording, wanted) =>
    wanted === NONE ? !readPlace(recording) : normalizePlace(readPlace(recording)) === wanted,
  period: (recording, wanted, { now }) =>
    wanted.includes("-")
      ? getMonth(recording) === wanted
      : recording.t >= now - Number(wanted) * DAY,
  // Une fiche venue d'ailleurs n'a pas le son, mais la liste `hs` des appareils qui l'ont.
  device: ({ blob, hs: holders = [] }, wanted) =>
    wanted === HERE ? Boolean(blob) : !blob && holders.includes(wanted),
};
const normalizePlace = (place) => place.toLowerCase();

export const isFiltering = (filters) => Object.keys(NO_FILTERS).some((name) => filters[name]);

/** `tools` : `{ now, scan : avancement de la reconnaissance }`. */
export const matchesFilters = (recording, filters, tools) =>
  Object.entries(TESTS).every(
    ([name, test]) => !filters[name] || test(recording, filters[name], tools),
  );

const byText = (read) => (a, b) =>
  !read(a) - !read(b) || read(a).localeCompare(read(b), "fr", { numeric: true }) || b.t - a.t;
const ORDERS = {
  [RECENT]: (a, b) => b.t - a.t,
  oldest: (a, b) => a.t - b.t,
  name: byText(({ name }) => name || ""),
  place: byText((recording) => normalizePlace(readPlace(recording))),
};
export const sortRecordings = (recordings, order) =>
  [...recordings].sort(ORDERS[order] || ORDERS[RECENT]);

/** Ce qui existe vraiment : `{ contexts, places: [{ value, label }], months }`. */
export function listChoices(recordings) {
  const places = new Map();
  for (const place of recordings.map(readPlace).filter(Boolean)) {
    if (!places.has(normalizePlace(place))) places.set(normalizePlace(place), place);
  }
  return {
    contexts: [...new Set(recordings.map(({ ctx }) => ctx).filter(Boolean))],
    places: [...places]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label)),
    months: [...new Set(recordings.map(getMonth))].sort().reverse(),
  };
}
