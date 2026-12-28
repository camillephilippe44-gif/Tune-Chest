/** Pages du Live : sommaire, une page par chanson, morceau ou suite. */
import { listPartKeys } from "../../../shared/music/tune-keys.js";
import { getMySet } from "../../../services/my-sets.js";
import { describeCapos } from "../../../shared/capo/capos.js";
import { createInstrumentBadges } from "../../../shared/instruments/badges.js";
import { transposeKeyName } from "../../../shared/music/transpose-abc.js";
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { displayTitle, findTune, translate } from "../../../bridges/common.js";
import {
  createCellGrid,
  createFreeSheet,
  createSetSheet,
  findBandSet,
} from "../../../bridges/songs.js";
import { createChordControls } from "../chord-controls.js";
import { createLyrics } from "../lyrics-view.js";
import {
  BAND_SET,
  DELETED_SET,
  describeEvent,
  describeItems,
  findItemSet,
  findItemSong,
  getItemColor,
  HEADING,
  SONG,
} from "../setlist-items.js";
import { createSongGrid, hasGrid } from "../song-grid.js";
import { render } from "../templates.js";
import { getSetShift, getShift } from "../transposition.js";
import { areChordsHidden } from "../view-settings.js";
import { hasLyrics } from "../lyrics-versions.js";
import { liveSettings } from "./live-settings.js";

const GRID_RATIO = 0.85;
const SET = "s";
const NO_SHIFT = { semitones: 0, spelling: null };

/** Une page par titre : `{ item, line }`. Le sommaire, en premier, n'en a pas. */
export function listPages(setlist) {
  const lines = describeItems(setlist);
  const pages = setlist.items
    .map((item, index) => ({ item, line: lines[index] }))
    .filter(({ item }) => item.k !== HEADING);
  return [{ item: null, line: null }, ...pages];
}

/** `goToPage(index)` : une ligne du sommaire a été touchée. `redraw` : un accord a changé. */
export function createPage(setlist, pages, index, { goToPage, redraw }) {
  const { content, refs } = render("live-page");
  const { item, line } = pages[index];
  if (!item) {
    refs.content.append(createSummary(setlist, goToPage));
    return content;
  }
  refs.content.append(
    createTitle(item, line, pages.length - 1),
    ...createItemContent(setlist, item, redraw),
    createNext(pages[index + 1]),
  );
  return content;
}

function createItemContent(setlist, item, redraw) {
  if (item.k === SONG) return createSongContent(item, redraw);
  if (item.k === BAND_SET) return createBandSetContent(item);
  return createTunesContent(setlist, item);
}

const getTitle = ({ title }) => (title === DELETED_SET ? translate(title) : title);

function createSummary(setlist, goToPage) {
  const { content, refs } = render("live-summary");
  refs.name.textContent = setlist.name;
  setTextOrRemove(refs.event, describeEvent(setlist));
  let page = 0;
  describeItems(setlist).forEach((line, index) => {
    if (line.k === HEADING) {
      refs.lines.append(createHeading(line));
      return;
    }
    page += 1;
    refs.lines.append(createSummaryLine(setlist.items[index], line, page, goToPage));
  });
  return content;
}

function createHeading(line) {
  const { content, refs } = render("live-heading");
  refs.title.textContent = getTitle(line);
  fillRemark(refs.remark, line);
  return content;
}

function createSummaryLine(item, line, page, goToPage) {
  const { content, refs } = render("live-line");
  setCssVariables(refs.line, { "--item-color": getItemColor(item) });
  refs.number.textContent = line.num;
  refs.title.textContent = getTitle(line);
  setTextOrRemove(refs.tag, line.tag);
  setTextOrRemove(refs.detail, item.k !== SET && line.sub);
  fillInstruments(refs.instruments, line);
  fillRemark(refs.remark, line);
  refs.line.addEventListener("click", () => goToPage(page));
  return content;
}

function fillInstruments(holder, { musicians }) {
  if (musicians) holder.append(createInstrumentBadges(musicians));
  else holder.remove();
}

/** Qui chante ou joue, et la remarque. */
function fillRemark(holder, { who, txt, ownText }) {
  const text = [who, txt, ownText].filter(Boolean).join(" / ");
  if (!text) {
    holder.remove();
    return;
  }
  const { content, refs } = render("live-remark");
  refs.remark.textContent = text;
  holder.replaceWith(content);
}

function createTitle(item, line, count) {
  const { content, refs } = render("live-title");
  setCssVariables(refs.heading, { "--item-color": getItemColor(item) });
  refs.number.textContent = `${line.num} / ${count}`;
  refs.title.textContent = getTitle(line);
  setTextOrRemove(refs.tag, line.tag);
  setTextOrRemove(refs.artist, item.k === SONG && line.sub);
  fillInstruments(refs.instruments, line);
  fillRemark(refs.remark, line);
  return content;
}

/** Paroles et grille d'une chanson. */
export function createSongContent(item, redraw) {
  const song = findItemSong(item);
  if (!song) return [createNoLyrics()];
  const isWithGrid = hasGrid(song);
  const content = [createChordControls(song, redraw) || ""];
  if (hasLyrics(song)) {
    const holder = document.createElement("div");
    holder.className = "live-lyrics";
    holder.classList.toggle("live-fixed-width", liveSettings.isFixedWidth);
    const options = { shift: getShift(song), areChordsHidden: areChordsHidden(song) };
    holder.append(createLyrics(song, options));
    content.push(holder);
  } else if (!isWithGrid) content.push(createNoLyrics());
  if (isWithGrid && !(areChordsHidden(song) && hasLyrics(song))) {
    const holder = document.createElement("div");
    holder.className = "live-grid";
    holder.append(createSongGrid(song, getGridSize()));
    content.push(holder);
  }
  return content;
}

const getGridSize = () => Math.round(liveSettings.textSize * GRID_RATIO);
const createNoLyrics = () =>
  createMessage(
    "Pas encore de paroles pour cette chanson. Ajoute-les dans l’onglet Live → Paroles et textes.",
  );

function createMessage(text) {
  const { content, refs } = render("live-message");
  refs.message.textContent = text;
  return content;
}

function createTunesContent(setlist, item) {
  const ids = item.k === SET ? findItemSet(item)?.ids || [] : [item.tid];
  const sharedTunes = (setlist.sh && setlist.pool?.t) || {};
  const tunes = ids.map((id) => sharedTunes[String(id)] || findTune(id)).filter(Boolean);
  return tunes.length ? tunes.map((tune) => createTune(tune)) : [createMessage("Rien à afficher.")];
}

/** Set du groupe : sa note, puis sa grille libre ou celles de ses morceaux. */
function createBandSetContent({ z: id }) {
  const set = findBandSet(id);
  if (!set) return [createMessage("Rien à afficher.")];
  const { nt: ownNote } = getMySet(id);
  const texts = [describeCapos(set.parts), set.note, ownNote].filter(Boolean);
  const content = texts.map(createOwnText);
  if (set.sheet) return [...content, createSheetHolder(createSetSheet(set.sheet, set.parts))];
  if (set.tunes.length) return [...content, ...set.tunes.map(createPlayedTune)];
  return [...content, createMessage("Rien à afficher.")];
}

const createPlayedTune = (tune) => createTune(tune, getSetShift(tune.capo, tune.key));

function createSheetHolder(sheet) {
  const holder = document.createElement("div");
  holder.className = "live-grid zgv";
  setCssVariables(holder, { "font-size": `${getGridSize()}px` });
  holder.append(sheet);
  return holder;
}

/** Texte écrit par une personne : il n'est pas traduit. */
function createOwnText(text) {
  const { content, refs } = render("live-message");
  refs.message.classList.add("notr");
  refs.message.textContent = text;
  return content;
}

/** `shift` : écart avec les accords entendus, si on joue avec un capo. */
function createTune(tune, shift = NO_SHIFT) {
  const { content, refs } = render("live-tune");
  const { grid, sheet } = tune;
  const isWithGrid = Boolean(grid?.m?.length);
  refs.title.textContent = displayTitle(tune.title);
  const capo = isWithGrid && !sheet && grid.capo && !shift.semitones ? ` · capo ${grid.capo}` : "";
  refs.details.textContent = describeKeys(tune, shift) + capo;
  if (sheet) refs.grid.replaceWith(createSheetHolder(createFreeSheet(sheet, shift)));
  else if (isWithGrid) refs.grid.replaceWith(createCellGrid(grid, getGridSize(), shift));
  else {
    refs.grid.className = "live-no-grid";
    refs.grid.textContent = "Pas de grille pour ce morceau.";
  }
  return content;
}

/** « F#m / Emix », ou les tonalités jouées avec mon capo. */
const describeKeys = (tune, { semitones }) =>
  [...new Set(listPartKeys(tune).filter(Boolean))]
    .map((key) => transposeKeyName(key, -semitones))
    .join(" / ");

function createNext(page) {
  if (!page) return render("live-end").content;
  const { content, refs } = render("live-next");
  refs.title.textContent = getTitle(page.line);
  return content;
}
