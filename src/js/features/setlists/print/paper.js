/** Feuilles A4 d'une setlist : la page du plein écran, agrandie ou réduite, puis dessinée. */
import { updateCssVariables } from "../../../shared/dom.js";
import { last } from "../../../shared/lists.js";
import { createPage, fitPage } from "../page.js";
import { findLargestScale, paginate } from "../../../shared/print/pagination.js";
import { createBench, drawSheet, getSheet } from "../../../shared/print/sheets.js";

const SHEET = getSheet(false);
/** Page du plein écran : sa plus grande largeur et ses marges de côté (full-screen.css). */
const SCREEN_PAGE = { maxWidth: 900, margins: 44 };
const SCALES = { min: 0.25, max: 1.4 };

/** `setlist` mise en page hors de l'écran ; `remove()` à la fin. */
export function createPaper(setlist) {
  const bench = createBench("setlist-paper");
  let blocks = [];

  /** Page neuve, avec les tonalités, capos et prénoms du moment. */
  function fill() {
    const page = createPage(setlist);
    updateCssVariables(bench, { "--screen-line": `${getScreenLine()}px` });
    bench.replaceChildren(page);
    blocks = groupBlocks(page);
  }

  function layOut(scale) {
    updateCssVariables(bench, { "--paper-width": `${SHEET.width / scale}px` });
    const { top } = bench.getBoundingClientRect();
    const boxes = blocks.map((elements) => ({
      top: elements[0].getBoundingClientRect().top - top,
      bottom: last(elements).getBoundingClientRect().bottom - top,
    }));
    return paginate(boxes, SHEET.height / scale);
  }

  return {
    remove: () => bench.remove(),
    /** Mesurée sur la page neuve, telle qu'elle sera dessinée. */
    findScale(pageCount) {
      fill();
      return findLargestScale((scale) => layOut(scale).length <= pageCount, SCALES);
    },
    /** Une image par feuille. */
    draw(scale, density) {
      // Des titres déjà coupés pour une autre taille retrouvent leur texte entier.
      fill();
      const sheets = layOut(scale);
      fitPage(bench.firstElementChild);
      return sheets.map(({ top, first, last: end }) => {
        const elements = blocks.slice(first, end + 1).flat();
        return drawSheet(elements, { bench, sheet: SHEET, top, scale, density });
      });
    },
  };
}

/** Sur une seule ligne, un titre est coupé au même endroit que dans le plein écran. */
const getScreenLine = () =>
  Math.min(SCREEN_PAGE.maxWidth, document.documentElement.clientWidth - SCREEN_PAGE.margins);

/** L'en-tête reste avec le premier titre, et une présentation avec le titre qui la suit. */
function groupBlocks(page) {
  const blocks = [];
  let current = [...page.children].slice(0, -1);
  for (const element of page.lastElementChild.children) {
    current.push(element);
    if (element.classList.contains("transition")) continue;
    blocks.push(current);
    current = [];
  }
  return current.length ? [...blocks, current] : blocks;
}
