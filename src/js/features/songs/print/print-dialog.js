/** Imprimer une chanson ou en faire un PDF : réglages, aperçu fidèle. */
import { openDialog } from "../../../shared/dom.js";
import { stopPlayback, translate } from "../../../bridges/common.js";
import { createOutputButtons } from "../../../shared/print/output-buttons.js";
import { bindPrintOptions } from "../../../shared/print/print.js";
import {
  createPreview,
  createSheetsPdf,
  PREVIEWED,
  PRINTED,
  printSheets,
} from "../../../shared/print/sheets.js";
import { hasLyrics } from "../lyrics-versions.js";
import { hasGrid } from "../song-grid.js";
import { render } from "../templates.js";
import { changeSize, readPrintOptions, savePrintOptions } from "./print-options.js";
import { createSongSheets, isLandscape } from "./song-sheets.js";

export function openPrintDialog(song) {
  if (!song) return;
  stopPlayback();
  const options = readPrintOptions();
  const sheets = createSongSheets(song);
  const { refs } = render("print-dialog");
  const close = openDialog(refs.dialog, sheets.remove);
  let look = null;

  refs.title.textContent = `🎵 ${song.title}`;
  if (!hasLyrics(song) || !hasGrid(song)) refs.content.remove();
  if (!hasLyrics(song)) refs.chords.remove();
  refs.close.addEventListener("click", close);
  bindPrintOptions(refs.dialog, options, (name) => {
    if (name === "pg") options.dz = 0;
    draw();
  });
  refs.smaller.addEventListener("click", () => resize(-1));
  refs.larger.addEventListener("click", () => resize(1));
  const drawPrinted = () => sheets.draw(options, look, PRINTED);
  refs.outputs.replaceWith(
    createOutputButtons({
      name: song.title,
      print: () => printSheets(drawPrinted(), isLandscape(options)),
      createPdf: () => createSheetsPdf(drawPrinted(), isLandscape(options)),
    }),
  );
  requestAnimationFrame(draw);

  function resize(step) {
    changeSize(options, step);
    draw();
  }

  function draw() {
    if (!refs.dialog.isConnected) return;
    look = sheets.findLook(options);
    const pages = sheets.draw(options, look, PREVIEWED);
    refs.preview.replaceChildren(...pages.map(createPreview));
    refs.pageCount.textContent =
      pages.length < 2 ? translate("une page") : `${pages.length} ${translate("pages")}`;
    refs.size.textContent = `${look.size} px${options.dz ? "" : ` · ${translate("ajustée")}`}`;
    savePrintOptions(options);
  }
}
