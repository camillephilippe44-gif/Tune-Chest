/** Chanson en plein écran : tout tient sans défiler, avec le texte le plus grand possible. */
import { setCssVariables, updateCssVariables } from "../../../shared/dom.js";
import { fitGrids } from "../../../bridges/songs.js";
import { createLyrics } from "../lyrics-view.js";
import { createSongGrid } from "../song-grid.js";
import { render } from "../templates.js";
import { getShift } from "../transposition.js";
import {
  areChordsHidden,
  areVerseStartsLarge,
  GRID,
  hasFullScreenColors,
  invertFullScreen,
  isFullScreenDark,
  LYRICS,
  toggleVerseStarts,
} from "../view-settings.js";
import { hasLyrics } from "../lyrics-versions.js";
import { chooseLayout, findLargestSize } from "./text-layout.js";

const HIDE_DELAY = 2500;
const RESIZE_DELAY = 120;
const GRID_SIZE = 20;

/** `onClose` est appelée quand on le quitte. Rend `{ isOpen, close }`. */
export function openFullScreen(container, song, part, onClose = () => {}) {
  const { refs } = render("song-full-screen");
  const { screen, page } = refs;
  if (part !== GRID) {
    page.append(
      createLyrics(song, { shift: getShift(song), areChordsHidden: areChordsHidden(song) }),
    );
  }
  if (part !== LYRICS) page.append(createSongGrid(song, GRID_SIZE) || "");
  let isOpen = true;
  let hideTimer = null;
  let resizeTimer = null;

  screen.addEventListener("click", (event) => {
    event.stopPropagation();
    if (event.target.closest(".song-full-close")) close();
    else if (event.target.closest(".song-full-invert")) invert();
    else if (event.target.closest(".song-full-starts")) changeVerseStarts();
    else if (screen.classList.contains("is-quiet")) showButtons();
    else screen.classList.add("is-quiet");
  });
  addEventListener("resize", fitLater);
  showColors();
  if (part === GRID || !hasLyrics(song)) refs.starts.remove();
  showVerseStarts();
  container.append(screen);
  fit();
  showButtons();
  document.fonts?.ready.then(() => screen.isConnected && fit());
  return { isOpen: () => isOpen, close };

  function fit() {
    fitPage(screen, page);
    fitGrids(screen);
    centerPage(page);
  }

  /** Sans choix de la personne, le plein écran garde les couleurs de l'appli. */
  function showColors() {
    if (!hasFullScreenColors()) return;
    screen.classList.toggle("lydk", isFullScreenDark());
    screen.classList.toggle("lylt", !isFullScreenDark());
  }

  function invert() {
    invertFullScreen();
    showColors();
    showButtons();
  }

  function showVerseStarts() {
    page.classList.toggle("has-large-starts", areVerseStartsLarge());
    refs.starts.classList.toggle("on", areVerseStartsLarge());
    refs.starts.ariaPressed = String(areVerseStartsLarge());
  }

  function changeVerseStarts() {
    toggleVerseStarts();
    showVerseStarts();
    fit();
    showButtons();
  }

  function fitLater() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => screen.isConnected && fit(), RESIZE_DELAY);
  }

  function showButtons() {
    screen.classList.remove("is-quiet");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => screen.classList.add("is-quiet"), HIDE_DELAY);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    screen.remove();
    removeEventListener("resize", fitLater);
    onClose();
  }
}

function fitPage(screen, page) {
  screen.classList.add("is-measuring");
  const lines = [...page.querySelectorAll(".lyrics-line")];
  const blocks = [
    ...page.querySelectorAll(".lyrics-line, .lyrics-part, .lyrics-chords, .grid-section"),
  ];
  const isWiderThanBox = (element) => element.scrollWidth > element.clientWidth + 1;
  const setLayout = (columns, size) =>
    setCssVariables(page, { "--columns": columns, "--text-size": `${size}px` });

  const layout = chooseLayout((columns, keepsLines) => {
    page.classList.toggle("keeps-lines", keepsLines);
    const size = findLargestSize((candidate) => {
      setLayout(columns, candidate);
      return (
        !isWiderThanBox(page) &&
        page.scrollHeight <= page.clientHeight + 1 &&
        !blocks.some(isWiderThanBox)
      );
    });
    if (!size || keepsLines || !lines.length) return { size, cutLines: 0 };
    setLayout(columns, size);
    page.classList.add("keeps-lines");
    return { size, cutLines: lines.filter(isWiderThanBox).length / lines.length };
  });
  page.classList.toggle("keeps-lines", layout.keepsLines);
  setLayout(layout.columns, layout.size);
  screen.classList.remove("is-measuring");
}

/** Place la chanson au milieu de la hauteur, quand elle ne la remplit pas. */
function centerPage(page) {
  updateCssVariables(page, { "--page-offset": "" });
  const written = [...page.querySelectorAll(":not(:has(*), .lyrics-gap, .lyrics-traces)")]
    .map((element) => element.getBoundingClientRect())
    .filter(({ width, height }) => width && height);
  if (!written.length) return;
  const { top, bottom } = page.getBoundingClientRect();
  const above = Math.min(...written.map((box) => box.top)) - top;
  const below = bottom - Math.max(...written.map((box) => box.bottom));
  updateCssVariables(page, { "--page-offset": `${(below - above) / 2}px` });
}
