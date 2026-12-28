/** Ce que montre l'aperçu : partitions et grilles d'un set, ou paroles d'une chanson. */
import { changeMySet, getMyCapo, getMySet, LAST_FRET } from "../../../services/my-sets.js";
import { addOptions } from "../../../shared/dom.js";
import { removeWrittenChords } from "../../../shared/music/written-chords.js";
import { displayTitle, findTune, openSong, playTunes, saveData } from "../../../bridges/common.js";
import {
  createCellGrid,
  createSheetChoice,
  createSheetPreview,
  createSongPreview,
  findBandSet,
  fitGrids,
  getItemSet,
  getItemSong,
  getOpeningBars,
  getSetCapoShift,
  isGridFilled,
  openFreeSheet,
  openFullScore,
  renderPreview,
  togglePlayback,
} from "../../../bridges/setlists.js";
import { BAND_SET, NOTE, SET, SONG } from "../items.js";
import { render } from "../templates.js";

const GRID_TEXT_SIZE = 13;
const STOP = "■";
const NO_SHIFT = { semitones: 0, spelling: null };
/** Début de partition à dessiner une fois à l'écran. */
const openings = new WeakMap();

/** `redraw` ne redessine que l'aperçu ; `refresh`, tout l'écran. */
export function createPreviewContent({ item, setlist, refresh, redraw }) {
  if (item.k === SONG) return createSong(item, redraw);
  if (item.k === BAND_SET) return createBandSet(item.z, { refresh, redraw });
  return createTunes(listOwnTunes(item, setlist));
}

export const canPreview = ({ k: kind }) => kind !== NOTE;

export function drawScores(preview) {
  for (const holder of preview.querySelectorAll(".setlist-preview-score")) {
    renderPreview(holder, openings.get(holder));
  }
  fitGrids(preview);
}

function createSong(item, redraw) {
  const song = getItemSong(item);
  const content = createSongPreview(item, redraw);
  if (!song) return content;
  const { content: button, refs } = render("preview-song");
  refs.open.addEventListener("click", () =>
    openSong(song, { isFullScreen: true, onChange: redraw }),
  );
  return [...content, button];
}

/** Morceaux d'une suite à moi, ou partagée avec la setlist. */
function listOwnTunes(item, setlist) {
  const ids = item.k === SET ? getItemSet(item)?.ids || [] : [item.tid];
  const shared = (setlist.sh && setlist.pool?.t) || {};
  return ids.map((id) => shared[String(id)] || findTune(id)).filter(Boolean);
}

function createBandSet(id, { refresh, redraw }) {
  const set = findBandSet(id);
  if (!set) return [render("preview-empty").content];
  const shift = getSetCapoShift(getMyCapo(id), set.tunes[0]?.key);
  return [
    ...(set.note ? [createNote(set.note)] : []),
    createSetSheet(id, set, { shift, redraw }),
    ...createTunes(set.tunes, { shift, areGridsHidden: Boolean(set.sheet) }),
    createPersonal(id, refresh),
  ];
}

function createNote(text) {
  const { content, refs } = render("preview-note");
  refs.note.textContent = text;
  return content;
}

/** Ma grille du set d'abord, et un menu pour voir celles des autres. */
function createSetSheet(id, { sheet }, { shift, redraw }) {
  const openSheet = (options) => openFreeSheet(id, { ...options, onClose: redraw });
  if (!sheet) {
    const { content, refs } = render("preview-write");
    refs.write.addEventListener("click", () => openSheet({ isEditing: true }));
    return content;
  }
  const { content, refs } = render("preview-sheet");
  const onChoose = (options) => (options.isEditing ? openSheet(options) : redraw());
  refs.choice.replaceWith(createSheetChoice(id, onChoose) || "");
  refs.sheet.append(createSheetPreview(sheet, shift));
  onPress(refs.sheet, () => openSheet());
  return content;
}

function createTunes(tunes, { shift = NO_SHIFT, areGridsHidden = false } = {}) {
  if (!tunes.length) return [render("preview-empty").content];
  const playable = tunes.filter(({ abc }) => abc);
  const cards = tunes.map((tune) => createTune(tune, { shift, areGridsHidden }));
  return playable.length > 1 ? [createPlayAll(playable), ...cards] : cards;
}

const play = (button, tunes) =>
  togglePlayback(button, STOP, () => playTunes(tunes.map(({ abc }) => removeWrittenChords(abc))));

function createPlayAll(tunes) {
  const { content, refs } = render("preview-actions");
  refs.play.addEventListener("click", () => play(refs.play, tunes));
  return content;
}

function createTune(tune, { shift, areGridsHidden }) {
  const { content, refs } = render("preview-tune");
  refs.title.textContent = displayTitle(tune.title);
  if (tune.abc) {
    openings.set(refs.score, getOpeningBars(removeWrittenChords(tune.abc)));
    onPress(refs.score, () => openFullScore(tune.id));
    refs.play.addEventListener("click", () => play(refs.play, [tune]));
  } else for (const part of [refs.score, refs.play]) part.remove();
  const grid = !areGridsHidden && createGrid(tune, shift);
  if (grid) refs.grid.append(grid);
  else refs.grid.remove();
  return content;
}

function createGrid({ sheet, grid }, shift) {
  if (sheet) return createSheetPreview(sheet, shift);
  return isGridFilled(grid) && createCellGrid(grid, GRID_TEXT_SIZE, shift);
}

/** Mon capo et mes rappels : les autres membres ne les voient pas. */
function createPersonal(id, refresh) {
  const { content, refs } = render("preview-personal");
  const { capo, nt: notes } = getMySet(id);
  const frets = Array.from({ length: LAST_FRET }, (_, index) => String(index + 1));
  addOptions(
    refs.capo,
    frets.map((fret) => ({ value: fret, label: `Capo ${fret}` })),
  );
  refs.capo.value = capo || "";
  refs.capo.addEventListener("change", () => {
    changeMySet(id, "capo", Number(refs.capo.value));
    saveData();
    refresh();
  });
  refs.notes.value = notes || "";
  refs.notes.addEventListener("input", () => {
    changeMySet(id, "nt", refs.notes.value.trim() ? refs.notes.value : "");
    saveData();
  });
  return content;
}

function onPress(element, action) {
  element.addEventListener("click", action);
  element.addEventListener("keydown", ({ key }) => {
    if (key === "Enter") action();
  });
}
