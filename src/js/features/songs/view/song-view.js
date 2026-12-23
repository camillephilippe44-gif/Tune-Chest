/** Chanson en grand : paroles, grille ou les deux. L'écran reste allumé. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { stopPlayback } from "../../../shared/legacy.js";
import {
  createSongAttachments,
  keepScreenOn,
  openLink,
  openSongGrid,
} from "../../../shared/legacy-songs.js";
import { describeLink, getLinkIcon } from "../../../shared/links.js";
import { createChordControls } from "../chord-controls.js";
import { describeSong, getLinks } from "../library.js";
import { createLyrics } from "../lyrics-view.js";
import { createSongGrid, hasGrid } from "../song-grid.js";
import { render } from "../templates.js";
import { getShift } from "../transposition.js";
import {
  areChordsHidden,
  BOTH,
  getShownPart,
  getTextSize,
  GRID,
  LYRICS,
  setShownPart,
  setTextSize,
} from "../view-settings.js";
import { createAnnotations } from "./annotations.js";
import { openFullScreen } from "./full-screen.js";
import { enablePinchZoom } from "../../../shared/pinch-zoom.js";

const SIZE_STEP = 2;
/** La grille est écrite un peu plus petit que les paroles. */
const GRID_RATIO = 0.85;
let closeCurrent = () => {};

export function openSongView(song) {
  if (!song) return;
  stopPlayback();
  closeCurrent();
  const view = document.createElement("div");
  // Le lecteur (en bas de l'écran) et l'écran toujours allumé reconnaissent la chanson à son nom.
  view.id = "sgfs";
  view.className = "overlay song-view";
  const annotations = createAnnotations(view, song, drawLyrics);
  let fullScreen = null;
  let refs = {};

  document.addEventListener("keydown", closeOnEscape);
  document.body.append(view);
  closeCurrent = close;
  draw();
  keepScreenOn();

  function draw() {
    const scrollTop = refs.body?.scrollTop || 0;
    const { content, refs: newRefs } = render("song-view");
    refs = newRefs;
    const part = getPart(song);
    drawHeader(part);
    drawPage(part);
    view.replaceChildren(content);
    refs.body.scrollTop = scrollTop;
    annotations.attach(refs.body, refs.annotate.isConnected ? refs.annotate : null);
    enablePinchZoom(refs.body);
  }

  function drawHeader(part) {
    refs.title.textContent = song.title;
    refs.close.addEventListener("click", close);
    refs.smaller.addEventListener("click", () => resize(-SIZE_STEP));
    refs.larger.addEventListener("click", () => resize(SIZE_STEP));
    refs.fullScreen.addEventListener("click", () => {
      annotations.stop();
      fullScreen = openFullScreen(view, song, getFullScreenPart(song));
    });
    if (!song.ltx || part === GRID) refs.annotate.remove();
    if (!song.ltx) {
      refs.break.remove();
      refs.parts.remove();
      return;
    }
    if (!hasGrid(song)) refs.bothParts.remove();
    for (const button of refs.parts.children) {
      button.classList.toggle("on", button.dataset.part === part);
      button.addEventListener("click", () => {
        setShownPart(button.dataset.part);
        draw();
      });
    }
  }

  function drawPage(part) {
    setCssVariables(refs.page, { "--song-text-size": `${getTextSize()}px` });
    setTextOrRemove(refs.details, describeSong(song));
    setTextOrRemove(refs.notes, song.notes);
    refs.attachments.replaceWith(createSongAttachments(song));
    drawLinks();
    const controls = createChordControls(song, draw);
    if (controls) refs.controls.replaceWith(controls);
    else refs.controls.remove();
    if (part === GRID) refs.lyrics.remove();
    else drawLyrics();
    if (part === LYRICS) refs.gridPart.remove();
    else drawGrid();
  }

  function drawLinks() {
    const links = getLinks(song);
    if (!links.length) refs.links.remove();
    for (const { u: url, n: name } of links) {
      const button = document.createElement("button");
      button.textContent = `${getLinkIcon(url)} ${name || describeLink(url)?.site || "Lien"}`;
      button.addEventListener("click", () => openLink(url, name || song.title));
      refs.links.append(button);
    }
  }

  function drawLyrics() {
    const options = { shift: getShift(song), areChordsHidden: areChordsHidden() };
    refs.lyrics.replaceChildren(createLyrics(song, options));
  }

  function drawGrid() {
    const isPresent = hasGrid(song);
    if (isPresent) {
      refs.grid.append(createSongGrid(song, Math.round(getTextSize() * GRID_RATIO)) || "");
      refs.noGrid.remove();
    }
    refs.editGrid.textContent = isPresent ? "✏️ Modifier la grille" : "＋ Créer la grille";
    refs.editGrid.classList.toggle("p", !isPresent);
    refs.editGrid.addEventListener("click", () => openSongGrid(song.id, true, draw));
  }

  function resize(step) {
    setTextSize(getTextSize() + step);
    draw();
  }

  function closeOnEscape({ key }) {
    if (key !== "Escape" || document.querySelector(".free-window")) return;
    if (fullScreen?.isOpen()) fullScreen.close();
    else close();
  }

  function close() {
    fullScreen?.close();
    document.removeEventListener("keydown", closeOnEscape);
    view.remove();
    closeCurrent = () => {};
  }
}

/** Partie montrée : seulement ce qui existe. */
function getPart(song) {
  if (!song.ltx) return GRID;
  return getShownPart() === BOTH && !hasGrid(song) ? LYRICS : getShownPart();
}

function getFullScreenPart(song) {
  if (!song.ltx) return GRID;
  return hasGrid(song) ? getShownPart() : LYRICS;
}
