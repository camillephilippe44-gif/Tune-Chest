/** Feuilles A4 d'une setlist : la page du plein écran, agrandie ou réduite, puis dessinée. */
import { updateCssVariables } from "../../../shared/dom.js";
import { last } from "../../../shared/lists.js";
import { createPage, fitPage } from "../page.js";
import { paint } from "../../../shared/print/painter.js";
import { findLargestScale, paginate } from "../../../shared/print/pagination.js";

/** Partie imprimée, en pixels d'écran : A4 sans 12 mm de marge, avec un peu de jeu en bas. */
export const SHEET = { width: 703, height: 1020 };
/** Page du plein écran : sa plus grande largeur et ses marges de côté (full-screen.css). */
const SCREEN_PAGE = { maxWidth: 900, margins: 44 };
const SCALES = { min: 0.25, max: 1.4 };
/** Points dessinés par pixel : environ 250 par pouce sur la feuille, assez fin pour imprimer. */
export const PRINTED = 2.6;
export const PREVIEWED = 1.4;

/** `setlist` mise en page hors de l'écran ; `remove()` à la fin. */
export function createPaper(setlist) {
  const bench = document.createElement("div");
  bench.className = "setlist-paper";
  document.body.append(bench);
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
        return drawSheet(elements, { bench, top, scale, density });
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

function drawSheet(elements, { bench, top, scale, density }) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(SHEET.width * density);
  canvas.height = Math.round(SHEET.height * density);
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(density * scale, density * scale);
  const origin = bench.getBoundingClientRect();
  context.translate(-origin.left, -origin.top - top);
  for (const element of elements) paint(context, element);
  return canvas;
}
