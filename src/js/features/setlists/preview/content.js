/** Ce que montre l'aperçu : partitions et grilles d'un set, ou paroles d'une chanson. */
import { changeMyCapo, changeMySet, getMySet } from "../../../services/my-sets.js";
import { createCapoChoices } from "../../../shared/capo/capo-choice.js";
import { mountTunePanel } from "../../../shared/tune-panel/tune-panel.js";
import { removeWrittenChords } from "../../../shared/music/written-chords.js";
import { displayTitle, findTune, openSong, playTunes, saveData } from "../../../bridges/common.js";
import {
  createCellGrid,
  createSetSheet,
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
  if (item.k === SONG) return createSong(item, refresh);
  if (item.k === BAND_SET) return createBandSet(item.z, { itemKey: item.uid, refresh, redraw });
  return createTunes(listOwnTunes(item, setlist), { itemKey: item.uid || item.id, redraw });
}

export const canPreview = ({ k: kind }) => kind !== NOTE;

export function drawScores(preview) {
  for (const holder of preview.querySelectorAll(".setlist-preview-score")) {
    renderPreview(holder, openings.get(holder));
  }
  fitGrids(preview);
}

function createSong(item, refresh) {
  const song = getItemSong(item);
  const content = createSongPreview(item, refresh);
  if (!song) return content;
  const { content: button, refs } = render("preview-song");
  refs.open.addEventListener("click", () =>
    openSong(song, { isFullScreen: true, onChange: refresh }),
  );
  return [...content, button];
}

/** Morceaux d'une suite à moi, ou partagée avec la setlist. */
function listOwnTunes(item, setlist) {
  const ids = item.k === SET ? getItemSet(item)?.ids || [] : [item.tid];
  const shared = (setlist.sh && setlist.pool?.t) || {};
  return ids.map((id) => shared[String(id)] || findTune(id)).filter(Boolean);
}

function createBandSet(id, { itemKey, refresh, redraw }) {
  const set = findBandSet(id);
  if (!set) return [render("preview-empty").content];
  return [
    ...(set.note ? [createNote(set.note)] : []),
    createMySheet(id, set, redraw),
    ...createTunes(set.tunes, { areGridsHidden: Boolean(set.sheet), itemKey, redraw }),
    createPersonal(id, set, refresh),
  ];
}

function createNote(text) {
  const { content, refs } = render("preview-note");
  refs.note.textContent = text;
  return content;
}

/** Ma grille du set d'abord, et un menu pour voir celles des autres. */
function createMySheet(id, { sheet, parts }, redraw) {
  const openSheet = (options) => openFreeSheet(id, { ...options, onClose: redraw });
  if (!sheet) {
    const { content, refs } = render("preview-write");
    refs.write.addEventListener("click", () => openSheet({ isEditing: true }));
    return content;
  }
  const { content, refs } = render("preview-sheet");
  const onChoose = (options) => (options.isEditing ? openSheet(options) : redraw());
  refs.choice.replaceWith(createSheetChoice(id, onChoose) || "");
  refs.sheet.append(createSetSheet(sheet, parts));
  onPress(refs.sheet, () => openSheet());
  return content;
}

function createTunes(tunes, { areGridsHidden = false, itemKey, redraw }) {
  if (!tunes.length) return [render("preview-empty").content];
  const playable = tunes.filter(({ abc }) => abc);
  const cards = tunes.map((tune, index) =>
    createTune(tune, { areGridsHidden, redraw, key: `${itemKey}/${index}` }),
  );
  return playable.length > 1 ? [createPlayAll(playable), ...cards] : cards;
}

const play = (button, tunes) =>
  togglePlayback(button, STOP, () => playTunes(tunes.map(({ abc }) => removeWrittenChords(abc))));

function createPlayAll(tunes) {
  const { content, refs } = render("preview-actions");
  refs.play.addEventListener("click", () => play(refs.play, tunes));
  return content;
}

function createTune(tune, { areGridsHidden, redraw, key }) {
  const { content, refs } = render("preview-tune");
  refs.name.textContent = displayTitle(tune.title);
  if (tune.abc) {
    openings.set(refs.score, getOpeningBars(removeWrittenChords(tune.abc)));
    refs.play.addEventListener("click", () => play(refs.play, [tune]));
  } else for (const part of [refs.score, refs.play]) part.remove();
  mountTunePanel({
    key,
    triggers: [refs.title, refs.score],
    anchor: refs.heading,
    tuneId: tune.id,
    title: tune.title,
    onChange: redraw,
    onToggle(isOpen) {
      refs.arrow.textContent = isOpen ? "▴" : "▾";
      for (const part of [refs.score, refs.play]) part.hidden = isOpen;
    },
  });
  const grid = !areGridsHidden && createGrid(tune);
  if (grid) refs.grid.append(grid);
  else refs.grid.remove();
  return content;
}

function createGrid({ sheet, grid, capo, key }) {
  const shift = capo ? getSetCapoShift(capo, key) : NO_SHIFT;
  if (sheet) return createSheetPreview(sheet, shift);
  return isGridFilled(grid) && createCellGrid(grid, GRID_TEXT_SIZE, shift);
}

/** Mes capos et mes rappels : les autres membres ne les voient pas. */
function createPersonal(id, { parts: tunes, canUseCapo }, refresh) {
  const { content, refs } = render("preview-personal");
  const tuneIds = tunes.map((tune) => tune.id);
  const chooseCapo = (tuneId, fret) => {
    changeMyCapo(id, tuneIds, tuneId, fret);
    saveData();
    refresh();
  };
  if (canUseCapo) refs.capos.append(...createCapoChoices(tunes, chooseCapo));
  const { nt: notes } = getMySet(id);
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
