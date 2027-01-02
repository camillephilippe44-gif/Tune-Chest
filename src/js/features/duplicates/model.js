/**
 * Doublons possibles : titres presque pareils, même rythme, même tonique. Le même air dans deux
 * tonalités est voulu : il n'est jamais proposé. `nd`, dans un morceau : `{ [autre]: 1 }`, ceux que
 * la personne garde en double. Calcul pur, testé par tests/unit/duplicates.test.mjs.
 */
import { normalizeTitle } from "../../core/tunes/titles.js";

const MIN_FUZZY_LENGTH = 8;
const LONG_TITLE = 12;

const getTonic = ({ key }) => /^\s*([A-G][#b♯♭]?)/.exec(key || "")?.[1] || "";
const getRhythm = ({ rhythm }) => String(rhythm || "").replace(/^single /, "");
const getNumber = (title) => title.replace(/\D/g, "");
const listNames = ({ title, ot }) => [...new Set([title, ot].map(normalizeTitle))].filter(Boolean);

/** `[[a, b]]`, sans les paires que l'on garde. */
export function findDuplicates(tunes) {
  const groups = new Map();
  for (const tune of tunes) {
    const place = `${getRhythm(tune)}|${getTonic(tune)}`;
    const names = listNames(tune);
    if (!groups.has(place)) groups.set(place, []);
    groups.get(place).push({ tune, names });
  }
  return [...groups.values()].flatMap(findPairs);
}

function findPairs(entries) {
  return entries.flatMap(({ tune, names }, index) =>
    entries
      .slice(index + 1)
      .filter((other) => !isKept(tune, other.tune) && haveSameName(names, other.names))
      .map((other) => [tune, other.tune]),
  );
}

const isKept = (a, b) => Boolean(a.nd?.[b.id] || b.nd?.[a.id]);
const haveSameName = (names, others) =>
  names.some((name) => others.some((other) => isAlmostSame(name, other)));

/** « Maid… » et « Maids… » ; « … n° 2 » et « … n° 3 » sont deux airs. */
function isAlmostSame(a, b) {
  if (a === b) return true;
  const length = Math.min(a.length, b.length);
  if (length < MIN_FUZZY_LENGTH || getNumber(a) !== getNumber(b)) return false;
  return countDifferences(a, b) <= (length < LONG_TITLE ? 1 : 2);
}

/** Nombre de lettres à ajouter, enlever ou changer ; arrêté tôt si les longueurs sont trop loin. */
function countDifferences(a, b) {
  if (Math.abs(a.length - b.length) > 2) return Infinity;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let row = 1; row <= a.length; row++) {
    const current = [row];
    for (let column = 1; column <= b.length; column++) {
      const change = a[row - 1] === b[column - 1] ? 0 : 1;
      current[column] = Math.min(
        previous[column] + 1,
        current[column - 1] + 1,
        previous[column - 1] + change,
      );
    }
    previous = current;
  }
  return previous[b.length];
}

export function keepBoth(a, b) {
  a.nd = { ...a.nd, [b.id]: 1 };
}

/** Ce qui décrit la partition ou l'origine : chacun garde le sien. */
const OWN_FIELDS = new Set(
  (
    "id title ot rhythm key parts bars abc vs pk grid gfirst learn draft wip from src tsid " +
    "added alts nd"
  ).split(" "),
);
const isEmpty = (value) =>
  value == null || value === "" || value === false || (Array.isArray(value) && !value.length);

/** Avant de supprimer `removed` : ses notes, son niveau… si `kept` n'en a pas. */
export function completeWith(kept, removed) {
  for (const [name, value] of Object.entries(removed)) {
    if (!OWN_FIELDS.has(name) && isEmpty(kept[name]) && !isEmpty(value)) kept[name] = value;
  }
  if (!kept.grid && removed.grid && kept.bars === removed.bars) kept.grid = removed.grid;
}
