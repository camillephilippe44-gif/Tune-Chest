/** Page imprimée d'une chanson, et taille du texte qui la remplit. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { describeSong } from "../library.js";
import { createLyrics, isMostlyCentered } from "../lyrics-view.js";
import { createSongGrid, hasGrid } from "../song-grid.js";
import { render } from "../templates.js";
import { getPlayedSong, getShift } from "../transposition.js";
import { findLargestSize } from "../view/text-layout.js";
import { GRID, LYRICS } from "../view-settings.js";
import { hasLyrics } from "../lyrics-versions.js";
import { getPageSize, hasFixedHeight } from "./print-options.js";

const GRID_RATIO = 0.8;
const SMALLEST = 8;
const LARGEST = 96;
const PRECISION = 0.5;
/** En dessous, mieux vaut couper les lignes qu'écrire si petit. */
const READABLE = 13;
const SMALLEST_CHOSEN = 6;
const STEP = 0.08;

export function createSongPaper(song, options, { size, keepsLines }) {
  const { refs } = render("song-paper");
  const { paper } = refs;
  const { height } = getPageSize(options);
  setCssVariables(paper, {
    "--paper-text-size": `${size}px`,
    "--paper-columns": options.co,
    "--paper-height": `${height}px`,
  });
  paper.classList.toggle("is-in-columns", options.co > 1);
  paper.classList.toggle("has-fixed-height", hasFixedHeight(options));
  paper.classList.toggle("is-black", !options.cl);
  paper.classList.toggle("keeps-lines", keepsLines);
  paper.classList.toggle("is-centered", isMostlyCentered(song));
  setTextOrRemove(refs.title, options.ti && song.title);
  setTextOrRemove(refs.details, options.hd && removeIcons(describeSong(getPlayedSong(song))));
  const part = getPrintedPart(song, options);
  if (part !== GRID && hasLyrics(song)) {
    const lyrics = createLyrics(song, { shift: getShift(song), areChordsHidden: !options.ch });
    refs.lyrics.replaceWith(lyrics);
  } else refs.lyrics.remove();
  if (part !== LYRICS && hasGrid(song)) {
    refs.grid.append(createSongGrid(song, Math.round(size * GRID_RATIO)));
  } else refs.grid.remove();
  return paper;
}

/** Les émojis deviennent des icônes à l'écran ; sur le papier, le texte suffit. */
const removeIcons = (text) => text.replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, "");

function getPrintedPart(song, { w: part }) {
  if (hasLyrics(song) && hasGrid(song)) return part;
  return hasLyrics(song) ? LYRICS : GRID;
}

function measure(bench, song, options, look) {
  const paper = createSongPaper(song, options, look);
  setCssVariables(bench, { "--paper-width": `${getPageSize(options).width}px` });
  bench.replaceChildren(paper);
  const gap = parseFloat(getComputedStyle(paper).columnGap) || 0;
  const lyrics = paper.querySelector(".lyrics");
  const longestLine = lyrics ? parseFloat(getComputedStyle(lyrics).width) : 0;
  return { width: paper.scrollWidth, height: paper.scrollHeight, gap, longestLine };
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

  function fits({ width, height, gap, longestLine }) {
    const page = getPageSize(options);
    if (hasFixedHeight(options)) {
      const column = (page.width - (options.co - 1) * gap) / options.co;
      if (longestLine > column + 1) return false;
      // Une deuxième feuille ajoute sa largeur, et l'espace entre deux colonnes.
      const largest = options.pg * page.width + (options.pg - 1) * gap;
      return width <= largest + 2 && height <= page.height + 2;
    }
    if (options.co < 2 && width > page.width + 1) return false;
    return height <= options.pg * page.height;
  }
}
