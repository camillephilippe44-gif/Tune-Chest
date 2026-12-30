/**
 * Imprimer une grille ou en faire un PDF : réglages, aperçu fidèle.
 *
 * Réglages gardés : or (p ou l : portrait, paysage), hd (rythme, tonalité, compositeur). Les
 * diagrammes (dg) sont d'abord ceux de l'écran ; les changer ici ne change pas l'écran.
 */
import { translate } from "../../../bridges/common.js";
import {
  createInstrumentSelect,
  getDiagramPlace,
  getInstrument,
  NO_DIAGRAM,
  setInstrument,
} from "../../../bridges/diagrams.js";
import { openDialog } from "../../../shared/dom.js";
import { createImagePdf, readJpeg } from "../../../shared/print/pdf-writer.js";
import { bindPrintOptions, printPage } from "../../../shared/print/print.js";
import { sharePdf } from "../../../shared/print/share-file.js";
import { readSetting, writeSetting } from "../../../shared/storage.js";
import { displayTitle } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { createGridPaper, getSheet, PREVIEWED, PRINTED } from "./grid-paper.js";

export const EXPORT = "export";
export const PRINT = "print";
const TITLES = { [EXPORT]: "📄 Exporter en PDF", [PRINT]: "🖨 Imprimer" };
const KEY = "tc_gprint";
const DEFAULTS = { or: "p", hd: true };
/** Un cran de taille. */
const STEP = 1.1;
const MAX_STEPS = 10;

export function openGridOutput(tune, grid, action) {
  const { refs } = render("grid-output");
  const paper = createGridPaper(tune, grid);
  const previousInstrument = getInstrument();
  const options = { ...DEFAULTS, ...readSetting(KEY, {}), dg: Number(getDiagramPlace()) };
  const close = openDialog(refs.dialog, () => {
    paper.remove();
    setInstrument(previousInstrument);
  });
  let steps = 0;

  refs.title.textContent = TITLES[action];
  refs.confirm.textContent = TITLES[action];
  refs.close.addEventListener("click", close);
  bindPrintOptions(refs.dialog, options, () => {
    writeSetting(KEY, { or: options.or, hd: options.hd });
    steps = 0;
    draw();
  });
  const instrument = createInstrumentSelect();
  instrument.addEventListener("change", () => {
    setInstrument(instrument.value);
    draw();
  });
  refs.instrument.append(instrument);
  const resize = (step) => {
    steps = Math.max(-MAX_STEPS, Math.min(MAX_STEPS, steps + step));
    draw();
  };
  refs.smaller.addEventListener("click", () => resize(-1));
  refs.larger.addEventListener("click", () => resize(1));
  refs.confirm.addEventListener("click", () => {
    const { sheets } = drawSheets(PRINTED);
    const { isLandscape, width } = getSheet(options);
    if (action === EXPORT) {
      sharePdf(displayTitle(tune.title), createImagePdf(sheets.map(readJpeg), { isLandscape }));
      return;
    }
    for (const sheet of sheets) sheet.className = "printed-sheet";
    printPage(sheets, { isLandscape, width });
  });
  draw();

  function drawSheets(density) {
    return paper.draw({ ...options, dg: String(options.dg), zoom: STEP ** steps, density });
  }

  function draw() {
    refs.instrument.hidden = String(options.dg) === NO_DIAGRAM;
    const { sheets } = drawSheets(PREVIEWED);
    const pages = sheets.length < 2 ? translate("une page") : `${sheets.length} pages`;
    refs.size.textContent = `${Math.round(100 * STEP ** steps)} % · ${pages}`;
    refs.preview.replaceChildren(...sheets.map(createPreview));
  }
}

function createPreview(sheet) {
  const page = document.createElement("div");
  page.className = "paper-preview";
  page.append(sheet);
  return page;
}
