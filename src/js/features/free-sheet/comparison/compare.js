/**
 * Comparer deux grilles libres mesure par mesure, même si leurs blocs ne sont pas les mêmes. Les
 * parties se retrouvent par leur nom (titre ou repère), puis par leur ordre et leurs accords. Aucun
 * accès à l'écran, testé.
 */
import { setChordColor } from "../../../shared/chord-timing.js";
import { isChord, listParts } from "../../../shared/music/bar-places.js";
import { last } from "../../../shared/lists.js";
import { getLabel, getOffset, isBars, TITLE } from "../elements.js";
import { hasLabelPerRow } from "../left-labels.js";

const BARS_PER_ROW = 4;
/** Prix d'un rapprochement : on garde l'ensemble le moins cher. */
const DIFFERENT_BARS = 1;
const LONELY_BAR = 0.75;
const OTHER_PART = 1.6;
const SAME_START = -0.5;
/** En dessous, les deux grilles sont trop différentes pour les rapprocher. */
const ENOUGH_SAME = 1 / 3;
const SHARPS = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#", Cb: "B", Fb: "E" };

const simplifyName = (name) => String(name).trim().toLowerCase().replace(/['’]/g, "′");
const useSharps = (chord) =>
  chord.replace(/(^|\/)([A-G]b)/g, (_, start, note) => start + SHARPS[note]);

/**
 * Accords entendus dans une mesure : `[{ start, chord }]`. Un accord tenu ou répété ne compte
 * qu'une fois ; une mesure vide garde l'accord d'avant.
 */
function listHeard(bar, previous) {
  const parts = listParts(bar);
  const total = parts.reduce((sum, { length }) => sum + length, 0);
  const heard = [];
  let current = "";
  for (const { chord, index } of parts) {
    const played = isChord(chord) ? setChordColor(chord, "") : current || previous;
    if (played && played !== current) heard.push({ start: index / total, chord: played });
    current = played;
  }
  return heard;
}

/** Toutes les mesures dans l'ordre, avec le nom de leur partie. */
function listNamedBars({ e: elements = [] }) {
  const bars = [];
  let part = "";
  let position = 0;
  let previous = "";
  const startPart = (name) => {
    part = simplifyName(name);
    position = 0;
  };
  for (const element of elements) {
    if (element.k === TITLE && element.tx?.trim()) startPart(element.tx);
    if (!isBars(element)) continue;
    const isPerRow = hasLabelPerRow(element);
    element.m.forEach((bar, barIndex) => {
      const place = barIndex + getOffset(element);
      const isRowStart = barIndex === 0 || place % BARS_PER_ROW === 0;
      const row = Math.floor(place / BARS_PER_ROW);
      const label = isRowStart && (barIndex === 0 || isPerRow) && getLabel(element, row);
      if (label) startPart(label);
      const heard = listHeard(bar, previous);
      previous = last(heard)?.chord || previous;
      const key = heard.map(({ start, chord }) => `${start.toFixed(2)}${useSharps(chord)}`).join();
      const chords = heard.map(({ chord }) => chord);
      bars.push({ elementId: element.id, barIndex, part, position, key, chords });
      position++;
    });
  }
  return bars;
}

function createPricing(own, other) {
  const names = [own, other].map((bars) => new Set(bars.map(({ part }) => part)));
  const isShared = (name) => name && names.every((known) => known.has(name));
  return (a, b) => {
    let price = a.key === b.key ? 0 : DIFFERENT_BARS;
    if (a.part !== b.part && (isShared(a.part) || isShared(b.part))) price += OTHER_PART;
    if (a.part && a.part === b.part && !a.position && !b.position) price += SAME_START;
    return price;
  };
}

/** Rapprochement le moins cher : des paires de mesures, avec `null` en face de celle qui est seule. */
function pairBars(own, other) {
  const getPrice = createPricing(own, other);
  const prices = Array.from({ length: own.length + 1 }, (_, row) =>
    Array.from({ length: other.length + 1 }, (_, column) =>
      row && column ? 0 : (row + column) * LONELY_BAR,
    ),
  );
  const getChoices = (row, column) => [
    row && column ? prices[row - 1][column - 1] + getPrice(own[row - 1], other[column - 1]) : NaN,
    row ? prices[row - 1][column] + LONELY_BAR : NaN,
    column ? prices[row][column - 1] + LONELY_BAR : NaN,
  ];
  for (let row = 1; row <= own.length; row++) {
    for (let column = 1; column <= other.length; column++) {
      prices[row][column] = Math.min(...getChoices(row, column));
    }
  }
  const pairs = [];
  let [row, column] = [own.length, other.length];
  while (row || column) {
    const choice = getChoices(row, column).indexOf(
      Math.min(...getChoices(row, column).filter((price) => !Number.isNaN(price))),
    );
    const isOwn = choice !== 2;
    const isOther = choice !== 1;
    pairs.unshift([isOwn ? own[row - 1] : null, isOther ? other[column - 1] : null]);
    row -= Number(isOwn);
    column -= Number(isOther);
  }
  return pairs;
}

/**
 * `changed` : mes mesures différentes, `[{ elementId, barIndex, chords }]`, avec les accords de
 * l'autre, ou `null` s'il n'a pas cette mesure ; `missing` : les mesures qu'il a en plus,
 * `[{ elementId, bars: [accords] }]`, à lire après cet élément (`null` : au début) ; `count` : nombre
 * de différences ; `isClose` : assez semblables pour être comparées mesure par mesure.
 */
export function compareSheets(sheet, otherSheet) {
  const [own, other] = [listNamedBars(sheet), listNamedBars(otherSheet)];
  const pairs = pairBars(own, other);
  const changed = [];
  const missing = [];
  let elementId = null;
  let sameCount = 0;
  for (const [mine, theirs] of pairs) {
    if (mine) ({ elementId } = mine);
    if (!mine) addMissing(theirs);
    else if (mine.key === theirs?.key) sameCount++;
    else changed.push({ elementId, barIndex: mine.barIndex, chords: theirs?.chords || null });
  }
  const shortest = Math.min(own.length, other.length);
  const isClose = own.length === other.length || sameCount >= shortest * ENOUGH_SAME;
  const count = changed.length + missing.reduce((sum, { bars }) => sum + bars.length, 0);
  return { changed, missing, count, isClose };

  function addMissing({ chords }) {
    const group = last(missing);
    if (group && group.elementId === elementId) group.bars.push(chords);
    else missing.push({ elementId, bars: [chords] });
  }
}
