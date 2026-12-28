/** Exporter une setlist en PDF ou l'imprimer : aperçu fidèle au plein écran, taille et pages. */
import { openDialog } from "../../../shared/dom.js";
import { bindPrintOptions, printPage } from "../../../shared/print/print.js";
import { translate } from "../../../bridges/common.js";
import { canUseCapoInSetlist, loadMusicianFirstNames } from "../../../bridges/setlists.js";
import { mountShownChoice } from "../page.js";
import { sharePdf } from "../share.js";
import { render } from "../templates.js";
import { createPaper, PREVIEWED, PRINTED, SHEET } from "./paper.js";
import { createImagePdf, readJpeg } from "./pdf-writer.js";

export const EXPORT = "export";
export const PRINT = "print";
const TITLES = { [EXPORT]: "📄 Exporter en PDF", [PRINT]: "🖨 Imprimer" };
/** Un cran de taille. */
const STEP = 1.08;
const MAX_STEPS = 12;

/** De base, tout tient sur une page. */
export function openOutputDialog(setlist, action) {
  const { refs } = render("setlist-output");
  const paper = createPaper(setlist);
  const close = openDialog(refs.dialog, () => paper.remove());
  const options = { pages: 1, steps: 0 };
  let scale = 1;

  refs.title.textContent = TITLES[action];
  refs.confirm.textContent = TITLES[action];
  bindPrintOptions(refs.dialog, options, () => {
    options.steps = 0;
    draw();
  });
  const refill = () => {
    paper.fill();
    draw();
  };
  mountShownChoice(refs.keys, "key", refill);
  if (canUseCapoInSetlist(setlist)) mountShownChoice(refs.capos, "capo", refill);
  else refs.capos.remove();
  refs.smaller.addEventListener("click", () => resize(-1));
  refs.larger.addEventListener("click", () => resize(1));
  refs.close.addEventListener("click", close);
  refs.confirm.addEventListener("click", () => {
    const sheets = paper.draw(scale, PRINTED);
    if (action === EXPORT) sharePdf(setlist.name, createImagePdf(sheets.map(readJpeg)));
    else printSheets(sheets);
  });
  refill();
  loadMusicianFirstNames(setlist).then((hasChanged) => {
    if (hasChanged && refs.dialog.isConnected) refill();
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

function createPreview(sheet) {
  const page = document.createElement("div");
  page.className = "setlist-output-page";
  page.append(sheet);
  return page;
}

function printSheets(sheets) {
  for (const sheet of sheets) sheet.className = "setlist-printed-page";
  printPage(sheets, { isLandscape: false, width: SHEET.width });
}
