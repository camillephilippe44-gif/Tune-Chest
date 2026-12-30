/** Exporter une setlist en PDF ou l'imprimer : aperçu fidèle au plein écran, taille et pages. */
import { openDialog } from "../../../shared/dom.js";
import { createOutputButtons } from "../../../shared/print/output-buttons.js";
import { bindPrintOptions } from "../../../shared/print/print.js";
import {
  createPreview,
  createSheetsPdf,
  PREVIEWED,
  PRINTED,
  printSheets,
} from "../../../shared/print/sheets.js";
import { translate } from "../../../bridges/common.js";
import { loadMusicianFirstNames } from "../../../bridges/setlists.js";
import { mountDisplay } from "../display.js";
import { render } from "../templates.js";
import { createPaper } from "./paper.js";

/** Un cran de taille. */
const STEP = 1.08;
const MAX_STEPS = 12;

/** De base, tout tient sur une page. */
export function openOutputDialog(setlist, onClose = () => {}) {
  const { refs } = render("setlist-output");
  const paper = createPaper(setlist);
  const close = openDialog(refs.dialog, () => {
    paper.remove();
    onClose();
  });
  const options = { pages: 1, steps: 0 };
  let scale = 1;

  refs.title.textContent = `📋 ${setlist.name}`;
  bindPrintOptions(refs.dialog, options, () => {
    options.steps = 0;
    draw();
  });
  mountDisplay(refs, setlist, draw);
  refs.smaller.addEventListener("click", () => resize(-1));
  refs.larger.addEventListener("click", () => resize(1));
  refs.close.addEventListener("click", close);
  refs.outputs.replaceWith(
    createOutputButtons({
      name: setlist.name,
      print: () => printSheets(paper.draw(scale, PRINTED)),
      createPdf: () => createSheetsPdf(paper.draw(scale, PRINTED)),
    }),
  );
  draw();
  loadMusicianFirstNames(setlist).then((hasChanged) => {
    if (hasChanged && refs.dialog.isConnected) draw();
  });

  function resize(step) {
    options.steps = Math.max(-MAX_STEPS, Math.min(MAX_STEPS, options.steps + step));
    draw();
  }

  function draw() {
    scale = paper.findScale(options.pages) * STEP ** options.steps;
    const sheets = paper.draw(scale, PREVIEWED);
    const pages = sheets.length < 2 ? translate("une page") : `${sheets.length} pages`;
    refs.size.textContent = `${Math.round(scale * 100)} % · ${pages}`;
    refs.preview.replaceChildren(...sheets.map(createPreview));
  }
}
