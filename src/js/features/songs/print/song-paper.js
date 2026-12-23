/** Page imprimée d'une chanson, et taille du texte qui la remplit. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { describeSong } from "../library.js";
import { createLyrics, isMostlyCentered } from "../lyrics-view.js";
import { createSongGrid, hasGrid } from "../song-grid.js";
import { render } from "../templates.js";
import { chooseSpelling, getShift, readKeyChord } from "../transposition.js";
import { findLargestSize } from "../view/text-layout.js";
import { getCapo, getTransposition, GRID, LYRICS } from "../view-settings.js";
import { getPageSize, hasFixedHeight } from "./print-options.js";

const GRID_RATIO = 0.8;
const SMALLEST = 8;
const LARGEST = 96;
const PRECISION = 0.5;
/** En dessous, mieux vaut couper les lignes qu'écrire si petit. */
const READABLE = 13;
const SMALLEST_CHOSEN = 6;
const STEP = 0.08;

export function createSongPaper(song, options, { size, keepsLines, heightMargin = 0 }) {
  const { refs } = render("song-paper");
  const { paper } = refs;
  const { height } = getPageSize(options);
  setCssVariables(paper, {
    "--paper-text-size": `${size}px`,
    "--paper-columns": options.co,
    "--paper-height": `${height - heightMargin}px`,
  });
  paper.classList.toggle("is-in-columns", options.co > 1);
  paper.classList.toggle("has-fixed-height", hasFixedHeight(options));
  paper.classList.toggle("is-black", !options.cl);
  paper.classList.toggle("keeps-lines", keepsLines);
  paper.classList.toggle("is-centered", isMostlyCentered(song));
  setTextOrRemove(refs.title, options.ti && song.title);
  setTextOrRemove(refs.details, options.hd && describeSong(getPlayedSong(song)));
  const part = getPrintedPart(song, options);
  if (part !== GRID && song.ltx) {
    const lyrics = createLyrics(song, { shift: getShift(song), areChordsHidden: !options.ch });
    refs.lyrics.replaceWith(lyrics);
  } else refs.lyrics.remove();
  if (part !== LYRICS && hasGrid(song)) {
    refs.grid.append(createSongGrid(song, Math.round(size * GRID_RATIO)));
  } else refs.grid.remove();
  return paper;
}

function getPrintedPart(song, { w: part }) {
  if (song.ltx && hasGrid(song)) return part;
  return song.ltx ? LYRICS : GRID;
}

/** Infos telles qu'on joue la chanson : tonalité transposée, capo s'il est activé. */
function getPlayedSong(song) {
  const semitones = getTransposition(song);
  const key = readKeyChord(song.key);
  const played = { ...song, capo: getCapo(song) };
  if (semitones && key) played.key = transposeChord(key, semitones, chooseSpelling(key, semitones));
  return played;
}

/** Zone cachée où les pages sont mesurées. */
export function createMeasuringBench() {
  const bench = document.createElement("div");
  bench.className = "print-bench";
  document.body.append(bench);
  return bench;
}

function measure(bench, song, options, look) {
  const paper = createSongPaper(song, options, look);
  setCssVariables(bench, { "--paper-width": `${getPageSize(options).width}px` });
  bench.replaceChildren(paper);
  return { width: paper.scrollWidth, height: paper.scrollHeight };
}

/** Plus grande taille qui tient, sans couper les lignes si le texte reste lisible. */
export function chooseLook(bench, song, options) {
  const findSize = (keepsLines) => {
    const size = findLargestSize(
      (candidate) => fits(measure(bench, song, options, { size: candidate, keepsLines })),
      SMALLEST,
      LARGEST,
      PRECISION,
    );
    return Math.floor(size * 2) / 2;
  };
  const uncutSize = findSize(true);
  const keepsLines = uncutSize >= READABLE;
  const size = keepsLines ? uncutSize : findSize(false) || SMALLEST;
  const chosen = Math.round(size * (1 + STEP * options.dz) * 2) / 2;
  return { size: Math.max(SMALLEST_CHOSEN, chosen), keepsLines };

  function fits({ width, height }) {
    const page = getPageSize(options);
    if (hasFixedHeight(options)) return width <= page.width + 2 && height <= page.height + 2;
    if (options.co < 2 && width > page.width + 1) return false;
    return height <= options.pg * page.height;
  }
}

export function countPages(bench, song, options, look) {
  const page = getPageSize(options);
  const { width, height } = measure(bench, song, options, look);
  if (hasFixedHeight(options)) return width > page.width + 2 ? 2 : 1;
  return Math.max(1, Math.ceil((height - 2) / page.height));
}
