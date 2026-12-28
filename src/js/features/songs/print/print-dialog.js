/** Imprimer une chanson sur une page A4 : réglages, aperçu, impression. */
import { openDialog, setCssVariables } from "../../../shared/dom.js";
import { stopPlayback, translate } from "../../../bridges/common.js";
import { bindPrintOptions, printPage } from "../../../shared/print/print.js";
import { hasGrid } from "../song-grid.js";
import { render } from "../templates.js";
import {
  changeSize,
  getPageSize,
  LANDSCAPE,
  readPrintOptions,
  savePrintOptions,
} from "./print-options.js";
import { hasLyrics } from "../lyrics-versions.js";
import { chooseLook, countPages, createMeasuringBench, createSongPaper } from "./song-paper.js";

/** Marge de 12 mm pour 186 mm imprimés. */
const MARGIN_RATIO = 12 / 186;
const PREVIEW_WIDTH = 460;
const A4 = { long: 297, short: 210 };
/** Évite une deuxième page vide avec certaines imprimantes. */
const PRINT_HEIGHT_MARGIN = 6;

export function openPrintDialog(song) {
  if (!song) return;
  stopPlayback();
  const options = readPrintOptions();
  const bench = createMeasuringBench();
  const { refs } = render("print-dialog");
  const close = openDialog(refs.dialog, () => bench.remove());
  let look = null;

  refs.title.textContent = `🖨 ${translate("Imprimer")} · ${song.title}`;
  if (!hasLyrics(song) || !hasGrid(song)) refs.content.remove();
  if (!hasLyrics(song)) refs.chords.remove();
  refs.close.addEventListener("click", close);
  bindPrintOptions(refs.dialog, options, (name) => {
    if (name === "pg") options.dz = 0;
    draw();
  });
  refs.smaller.addEventListener("click", () => resize(-1));
  refs.larger.addEventListener("click", () => resize(1));
  refs.print.addEventListener("click", () => printSong(song, options, look));
  requestAnimationFrame(draw);

  function resize(step) {
    changeSize(options, step);
    draw();
  }

  function draw() {
    if (!refs.dialog.isConnected) return;
    look = chooseLook(bench, song, options);
    const pageCount = countPages(bench, song, options, look);
    drawPreview(pageCount);
    const pages = pageCount < 2 ? translate("une page") : `${pageCount} ${translate("pages")}`;
    refs.pageCount.textContent = `· ${pages}`;
    refs.size.textContent = `${look.size} px${options.dz ? "" : ` · ${translate("ajustée")}`}`;
    savePrintOptions(options);
  }

  function drawPreview(pageCount) {
    const { preview, previewPage } = refs;
    const isLandscape = options.or === LANDSCAPE;
    const { width } = getPageSize(options);
    const margin = MARGIN_RATIO * width;
    const paperWidth = isLandscape ? A4.long : A4.short;
    const paperHeight = isLandscape ? A4.short : A4.long;
    const largest = `${Math.round(PREVIEW_WIDTH / Math.sqrt(pageCount))}px`;
    setCssVariables(preview, {
      "--preview-ratio": `${paperWidth} / ${paperHeight * pageCount}`,
      "--preview-width": isLandscape ? "100%" : `min(100%, ${largest})`,
    });
    setCssVariables(previewPage, {
      "--paper-width": `${width}px`,
      "--paper-margin": `${margin}px`,
      "--paper-scale": preview.clientWidth / (width + 2 * margin),
    });
    previewPage.replaceChildren(createSongPaper(song, options, look));
    preview.replaceChildren(previewPage, ...createPageBreaks(pageCount));
  }
}

const createPageBreaks = (pageCount) =>
  Array.from({ length: pageCount - 1 }, (_, index) => {
    const line = document.createElement("i");
    line.className = "print-page-break";
    setCssVariables(line, { "--position": `${(100 * (index + 1)) / pageCount}%` });
    return line;
  });

function printSong(song, options, look) {
  const paper = createSongPaper(song, options, { ...look, heightMargin: PRINT_HEIGHT_MARGIN });
  const isLandscape = options.or === LANDSCAPE;
  printPage([paper], { isLandscape, width: getPageSize(options).width });
}
