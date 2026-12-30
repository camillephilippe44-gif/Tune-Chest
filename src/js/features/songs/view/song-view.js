/** Chanson en grand : paroles, grille ou les deux. L'écran reste allumé. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { stopPlayback } from "../../../bridges/common.js";
import {
  createSheetChoice,
  createSongAttachments,
  keepScreenOn,
  openLink,
  openSongGrid,
} from "../../../bridges/songs.js";
import { describeLink, getLinkIcon, listSongLinks } from "../../../shared/links.js";
import { createChordControls } from "../chord-controls.js";
import { openLyricsEditor } from "../editor/lyrics-editor.js";
import { openSongExport } from "../export-menu.js";
import { describeSong, isVisitedSong } from "../library.js";
import { fitLines, listFittedLines } from "../fit-lines.js";
import { createLyrics } from "../lyrics-view.js";
import { createSongScore, hasScore } from "../score/song-score.js";
import { createSongGrid, hasGrid } from "../song-grid.js";
import { render } from "../templates.js";
import { getPlayedSong } from "../transposition.js";
import { getShift } from "../transposition.js";
import {
  areChordsHidden,
  areVerseStartsLarge,
  BOTH,
  getLyricsSize,
  getShownPart,
  getTextSize,
  GRID,
  LYRICS,
  LYRICS_SIZES,
  SCORE,
  setShownPart,
  setTextSize,
} from "../view-settings.js";
import { createAnnotations } from "./annotations.js";
import { openFullScreen } from "./full-screen.js";
import { getShownName, openVersionsMenu } from "../versions-menu.js";
import { hasLyrics, hasVersions } from "../lyrics-versions.js";
import { enablePinchZoom } from "../../../shared/pinch-zoom.js";

const SIZE_STEP = 2;
/** La grille est écrite un peu plus petit que les paroles. */
const GRID_RATIO = 0.85;
let closeCurrent = () => {};

/**
 * `part` : partie demandée ; sinon, celle gardée pour cette chanson. `isFullScreen` : directement en
 * plein écran, et le quitter ferme la chanson. `onChange` : après une modification.
 */
export function openSongView(song, { part: askedPart, isFullScreen, onChange = () => {} } = {}) {
  if (!song) return;
  stopPlayback();
  closeCurrent();
  const view = document.createElement("div");
  // Le lecteur (en bas de l'écran) et l'écran toujours allumé reconnaissent la chanson à son nom.
  view.id = "sgfs";
  view.className = "overlay song-view";
  const annotations = createAnnotations(view, song, drawLyrics);
  let fullScreen = null;
  let part = getPart(song, askedPart || getShownPart(song));
  let refs = {};
  let textSize = 0;
  /** Plus grande taille où aucune ligne des paroles n'est coupée. */
  let fittedSize = LYRICS_SIZES.largest;

  document.addEventListener("keydown", closeOnEscape);
  addEventListener("resize", fitText);
  document.body.append(view);
  closeCurrent = close;
  draw();
  if (isFullScreen && canFillScreen(song)) showFullScreen(close);
  keepScreenOn();
  document.fonts?.ready.then(() => view.isConnected && fitText());

  function draw() {
    const scrollTop = refs.body?.scrollTop || 0;
    const { content, refs: newRefs } = render("song-view");
    refs = newRefs;
    part = getPart(song, part);
    // D'abord à l'écran : la taille du texte se mesure sur place.
    view.replaceChildren(content);
    drawHeader();
    drawPage();
    refs.body.scrollTop = scrollTop;
    annotations.attach(refs.body, refs.annotate.isConnected ? refs.annotate : null);
    enablePinchZoom(refs.body);
  }

  function drawHeader() {
    refs.title.textContent = song.title;
    refs.close.addEventListener("click", close);
    refs.smaller.addEventListener("click", () => resize(-SIZE_STEP));
    refs.larger.addEventListener("click", () => resize(SIZE_STEP));
    refs.fullScreen.addEventListener("click", () => showFullScreen());
    if (!canFillScreen(song) || part === SCORE) refs.fullScreen.remove();
    drawEditButton();
    if (!hasLyrics(song) && !hasScore(song)) {
      refs.break.remove();
      refs.parts.remove();
      return;
    }
    if (!hasLyrics(song)) refs.lyricsPart.remove();
    if (!hasLyrics(song) || !hasGrid(song)) refs.bothParts.remove();
    if (!hasScore(song)) refs.scorePart.remove();
    for (const button of refs.parts.children) {
      button.classList.toggle("on", button.dataset.part === part);
      button.addEventListener("click", () => {
        stopPlayback();
        part = button.dataset.part;
        setShownPart(song, part);
        draw();
      });
    }
  }

  function drawPage() {
    setTextOrRemove(refs.details, describeSong(getPlayedSong(song)));
    setTextOrRemove(refs.notes, song.notes);
    refs.attachments.replaceWith(createSongAttachments(song));
    drawLinks();
    drawControls();
    if (part === SCORE) refs.score.append(createSongScore(song, draw));
    else refs.score.remove();
    if (part === GRID || part === SCORE) refs.lyrics.remove();
    else drawLyrics();
    fitText();
    if (part === LYRICS || part === SCORE) refs.gridPart.remove();
    else drawGrid();
  }

  /** Le crayon modifie ce qu'on lit : la grille si elle est seule, sinon les paroles. */
  function drawEditButton() {
    if (part === SCORE || isVisitedSong(song)) {
      refs.edit.remove();
      return;
    }
    const isGrid = part === GRID;
    refs.edit.title = isGrid ? "Modifier la grille" : "Modifier les paroles";
    refs.edit.ariaLabel = refs.edit.title;
    refs.edit.addEventListener("click", isGrid ? editGrid : editLyrics);
  }

  function editLyrics() {
    annotations.stop();
    openLyricsEditor(song, redrawAll);
  }
  function editGrid() {
    openSongGrid(song.id, true, redrawAll);
  }
  /** Dans un groupe : une autre grille s'affiche ici, ou s'ouvre en grand pour l'écrire. */
  function showChosenGrid({ isEditing, ...options }) {
    if (isEditing) openSongGrid(song.id, true, redrawAll, options);
    else redrawAll();
  }
  function redrawAll() {
    onChange();
    draw();
  }

  function drawControls() {
    const controls = createChordControls(song, draw)?.firstElementChild;
    if (controls) refs.controls.prepend(...controls.children);
    if (!hasLyrics(song) || part === GRID || part === SCORE) refs.annotate.remove();
    if (hasLyrics(song) || hasGrid(song) || hasScore(song)) {
      refs.export.addEventListener("click", () => openSongExport(song));
    } else refs.export.remove();
    drawVersions();
    if (!refs.controls.children.length) refs.controls.remove();
  }

  /** Seulement si la chanson a plusieurs paroles ; les autres s'ajoutent depuis son menu. */
  function drawVersions() {
    const areLyricsShown = part !== SCORE && !(part === GRID && hasLyrics(song));
    if (!hasVersions(song) || !areLyricsShown) {
      refs.versions.remove();
      return;
    }
    refs.versions.textContent = `📝 ${getShownName(song)} ▾`;
    refs.versions.translate = false;
    refs.versions.addEventListener("click", () => {
      annotations.stop();
      openVersionsMenu(song, { onChange: redrawAll, onWrite: editLyrics });
    });
  }

  function drawLinks() {
    const links = listSongLinks(song);
    if (!links.length) refs.links.remove();
    for (const { u: url, n: name } of links) {
      const button = document.createElement("button");
      button.textContent = `${getLinkIcon(url)} ${name || describeLink(url)?.site || "Lien"}`;
      button.addEventListener("click", () => openLink(url, name || song.title));
      refs.links.append(button);
    }
  }

  function drawLyrics() {
    const options = {
      shift: getShift(song),
      areChordsHidden: areChordsHidden(song),
      hasLargeStarts: areVerseStartsLarge(),
    };
    refs.lyrics.replaceChildren(createLyrics(song, options));
  }

  /** Le plus grand possible, en gardant les lignes comme elles ont été écrites. */
  function fitText() {
    const setSize = (size) => setCssVariables(refs.page, { "--song-text-size": `${size}px` });
    const lines = refs.lyrics.isConnected ? listFittedLines(refs.lyrics) : [];
    fittedSize = lines.length
      ? fitLines(refs.lyrics, lines, { ...LYRICS_SIZES, setSize })
      : LYRICS_SIZES.largest;
    textSize = lines.length ? getLyricsSize(song, fittedSize) : getTextSize(song);
    setSize(textSize);
    refs.larger.disabled = textSize >= fittedSize;
  }

  function drawGrid() {
    const isPresent = hasGrid(song);
    refs.gridChoice.replaceWith(createSheetChoice(song.id, showChosenGrid) || "");
    if (isPresent) {
      refs.grid.append(createSongGrid(song, Math.round(textSize * GRID_RATIO)) || "");
      refs.noGrid.remove();
    }
    refs.editGrid.textContent = isPresent ? "✏️ Modifier la grille" : "＋ Créer la grille";
    refs.editGrid.classList.toggle("p", !isPresent);
    refs.editGrid.addEventListener("click", editGrid);
    if (isVisitedSong(song)) refs.editGrid.remove();
  }

  function resize(step) {
    // Au maximum, elle suivra aussi un écran plus large (téléphone tourné).
    const size = textSize + step;
    setTextSize(song, size >= fittedSize ? LYRICS_SIZES.largest : size);
    draw();
  }

  /** En revenant, la taille des débuts de couplets a pu changer. */
  function showFullScreen(onClose = () => view.isConnected && draw()) {
    annotations.stop();
    fullScreen = openFullScreen(view, song, getFullScreenPart(song, part), onClose);
  }

  function closeOnEscape({ key }) {
    if (key !== "Escape" || document.querySelector(".free-window, .lyrics-editor")) return;
    if (fullScreen?.isOpen()) fullScreen.close();
    else close();
  }

  function close() {
    if (!view.isConnected) return;
    view.remove();
    fullScreen?.close();
    stopPlayback();
    document.removeEventListener("keydown", closeOnEscape);
    removeEventListener("resize", fitText);
    closeCurrent = () => {};
  }
}

/** Partie montrée : seulement ce qui existe. */
function getPart(song, wanted) {
  if (wanted === SCORE && hasScore(song)) return SCORE;
  if (!hasLyrics(song)) return hasGrid(song) || !hasScore(song) ? GRID : SCORE;
  return wanted === SCORE || (wanted === BOTH && !hasGrid(song)) ? LYRICS : wanted;
}

const canFillScreen = (song) => Boolean(hasLyrics(song) || hasGrid(song));

function getFullScreenPart(song, part) {
  if (!hasLyrics(song)) return GRID;
  return hasGrid(song) && part !== SCORE ? part : LYRICS;
}
