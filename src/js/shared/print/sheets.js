/** Feuilles A4 dessinées : les mêmes pour l'aperçu, l'impression et le PDF. */
import { paint } from "./painter.js";
import { createImagePdf, readJpeg } from "./pdf-writer.js";
import { printPage } from "./print.js";

/** Partie imprimée, en pixels : A4 sans 12 mm de marge, avec un peu de jeu en bas. */
const PORTRAIT = { width: 703, height: 1020 };
const LANDSCAPE = { width: 1032, height: 690 };
/** Points dessinés par pixel : environ 250 par pouce sur la feuille, assez fin pour imprimer. */
export const PRINTED = 2.6;
export const PREVIEWED = 1.4;

export const getSheet = (isLandscape) => (isLandscape ? LANDSCAPE : PORTRAIT);

/** Zone hors de l'écran où une page est mise en page. */
export function createBench(className) {
  const bench = document.createElement("div");
  bench.className = className;
  document.body.append(bench);
  return bench;
}

/** Recopie `elements` sur une feuille. `left`, `top` : ce qui en est le coin, dans `bench`. */
export function drawSheet(elements, { bench, sheet, density, left = 0, top = 0, scale = 1 }) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sheet.width * density);
  canvas.height = Math.round(sheet.height * density);
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(density * scale, density * scale);
  const origin = bench.getBoundingClientRect();
  context.translate(-origin.left - left, -origin.top - top);
  for (const element of elements) paint(context, element);
  return canvas;
}

export function createPreview(sheet) {
  const page = document.createElement("div");
  page.className = "paper-preview";
  page.append(sheet);
  return page;
}

export function printSheets(sheets, isLandscape = false) {
  for (const sheet of sheets) sheet.className = "printed-sheet";
  printPage(sheets, { isLandscape, width: getSheet(isLandscape).width });
}

export const createSheetsPdf = (sheets, isLandscape = false) =>
  createImagePdf(sheets.map(readJpeg), { isLandscape });
