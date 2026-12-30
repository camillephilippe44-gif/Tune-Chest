/**
 * Grilles et partitions d'un titre, avec le nom de chacune de leurs parties, pour n'en montrer que
 * quelques-unes. Chaque source : `{ title, tune, names, draw(names) }` ; sans nom, `draw` montre tout.
 */
import {
  convertCellGrid,
  createCellGrid,
  createSetSheet,
  createSheetPreview,
  getCapoShift,
  getSetCapoShift,
  getSongParts,
  hasCellGrid,
  isGridFilled,
  listSheetPieces,
  takeSheetPieces,
} from "../../bridges/live-view.js";
import { countScoreRows, takeScoreRows } from "../../shared/abc/score-rows.js";
import { removeWrittenChords } from "../../shared/music/written-chords.js";

const NO_SHIFT = { semitones: 0, spelling: null };
const BETWEEN = "#";

/** Une ancienne grille à cases devient une feuille, dont les parties gardent toujours le même nom. */
function toSheet(grid) {
  const { e: elements } = convertCellGrid(grid);
  return { e: elements.map((element, index) => ({ ...element, id: `c${index}` })) };
}

/** Clé de chaque morceau : la même d'une fois à l'autre. */
const getTuneKey = ({ set }, tune, index) => set?.parts[index]?.id || tune.id || index;

/** `size` : taille du texte des grilles à cases. */
export function listGridSources({ set, song, tunes }, size) {
  if (song) return listSongGrid(song, size);
  if (set?.sheet) {
    const { sheet, parts } = set;
    const draw = (names) => createSetSheet(sheet, parts, names);
    return [{ title: "", names: listSheetPieces(sheet), draw }];
  }
  return tunes.map((tune, index) => createTuneGrid(tune, getTuneKey({ set }, tune, index), size));
}

function listSongGrid(song, size) {
  const sheet = getSongParts().getSheet(song) || (hasCellGrid(song) && toSheet(song.grid));
  if (!sheet) return [];
  const draw = (names) =>
    names.length
      ? createSheetPreview(takeSheetPieces(sheet, names), getCapoShift(song))
      : getSongParts().createGrid(song, size);
  return [{ title: "", names: listSheetPieces(sheet), draw }];
}

function createTuneGrid(tune, key, size) {
  const { title, grid, capo, sheet: freeSheet } = tune;
  const source = { title, tune, names: [], draw: null };
  if (!freeSheet && !isGridFilled(grid)) return source;
  const shift = capo ? getSetCapoShift(capo, tune.key) : NO_SHIFT;
  const sheet = freeSheet || toSheet(grid);
  const start = key + BETWEEN;
  return {
    ...source,
    names: listSheetPieces(sheet).map((name) => start + name),
    draw(names) {
      const own = names.map((name) => name.slice(start.length));
      if (own.length || freeSheet) return createSheetPreview(takeSheetPieces(sheet, own), shift);
      return createCellGrid(grid, size, shift);
    },
  };
}

/** `draw` rend le texte ABC des lignes voulues. */
export function listScoreSources({ set, song, tunes }) {
  const scores = song ? [{ title: "", id: song.id, abc: song.abc }] : tunes;
  return scores.flatMap((tune, index) => {
    if (!tune.abc) return [];
    const start = getTuneKey({ set }, tune, index) + BETWEEN;
    const abc = removeWrittenChords(tune.abc);
    const names = Array.from({ length: countScoreRows(abc) }, (_, row) => start + row);
    const draw = (chosen) =>
      chosen.length
        ? takeScoreRows(
            abc,
            chosen.map((name) => names.indexOf(name)),
          )
        : abc;
    return [{ title: tune.title, tune, names, draw }];
  });
}

/**
 * Sources à montrer, chacune avec ses parties choisies (`chosen`). Dès qu'un choix est fait, un
 * morceau dont rien n'est choisi n'apparaît plus ; si la grille a changé depuis, tout revient.
 */
export function applyPieces(sources, pieces) {
  const chosen = sources.map((source) => ({
    ...source,
    chosen: source.names.filter((name) => pieces.includes(name)),
  }));
  const isKnown = chosen.some((source) => source.chosen.length);
  return isKnown ? chosen.filter((source) => source.chosen.length) : chosen;
}
