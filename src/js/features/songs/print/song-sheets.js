/** Feuilles A4 d'une chanson, pour l'aperçu, l'impression et le PDF. */
import { setCssVariables } from "../../../shared/dom.js";
import { paginate } from "../../../shared/print/pagination.js";
import { createBench, drawSheet, getSheet } from "../../../shared/print/sheets.js";
import { LANDSCAPE } from "./print-options.js";
import { chooseLook, createSongPaper } from "./song-paper.js";

/** Réduit encore un peu le texte si le partage entre les pages a perdu de la place. */
const SIZE_STEP = 0.5;
const SMALLEST = 8;

export const isLandscape = ({ or: orientation }) => orientation === LANDSCAPE;

/** Mise en page hors de l'écran ; `remove()` à la fin. */
export function createSongSheets(song) {
  const bench = createBench("print-bench");
  return { draw, findLook, remove: () => bench.remove() };

  function findLook(options) {
    const look = chooseLook(bench, song, options);
    if (options.dz) return look;
    while (look.size > SMALLEST && layOut(options, look).length > options.pg) {
      look.size -= SIZE_STEP;
    }
    return look;
  }

  /** `density` : points par pixel. Rend une image par feuille. */
  function draw(options, look, density) {
    const sheet = getSheet(isLandscape(options));
    return layOut(options, look).map(({ elements, left, top }) =>
      drawSheet(elements, { bench, sheet, density, left, top }),
    );
  }

  /** Rend, pour chaque feuille, ce qu'elle contient et la place de son coin. */
  function layOut(options, look) {
    const paper = createSongPaper(song, options, look);
    setCssVariables(bench, { "--paper-width": `${getSheet(isLandscape(options)).width}px` });
    bench.replaceChildren(paper);
    return options.co > 1 ? layOutColumns(paper) : layOutLines(paper, options);
  }

  /** Les colonnes en trop se suivent vers la droite : une feuille par largeur de page. */
  function layOutColumns(paper) {
    const step = paper.clientWidth + parseFloat(getComputedStyle(paper).columnGap);
    const { top: paperTop } = paper.getBoundingClientRect();
    const textTop = paper.querySelector(".lyrics")?.getBoundingClientRect().top ?? paperTop;
    const count = Math.max(1, Math.ceil((paper.scrollWidth - 2) / step));
    return Array.from({ length: count }, (_, index) => ({
      elements: [paper],
      left: index * step,
      // Le titre n'est que sur la première feuille.
      top: index ? textTop - paperTop : 0,
    }));
  }

  function layOutLines(paper, options) {
    const { height } = getSheet(isLandscape(options));
    const origin = bench.getBoundingClientRect().top;
    const blocks = listBlocks(paper, height);
    const boxes = blocks.map((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return { top: top - origin, bottom: bottom - origin };
    });
    return paginate(boxes, height).map(({ top, first, last }) => ({
      elements: blocks.slice(first, last + 1),
      left: 0,
      top,
    }));
  }
}

/** Ce qu'on ne coupe pas : chaque ligne de paroles, et la grille si elle tient sur une feuille. */
function listBlocks(paper, pageHeight) {
  return [...paper.children].flatMap((part) => {
    if (part.matches(".lyrics")) return [...part.children];
    const grid = part.firstElementChild;
    return grid && part.offsetHeight > pageHeight ? [...grid.children] : [part];
  });
}
