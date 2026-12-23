/** Imprimer une chanson sur une page A4 : réglages, aperçu, impression. */
import { openDialog, setCssVariables } from "../../../shared/dom.js";
import { notify, stopPlayback, translate } from "../../../shared/legacy.js";
import { hasGrid } from "../song-grid.js";
import { render } from "../templates.js";
import {
  changeSize,
  getPageSize,
  LANDSCAPE,
  readPrintOptions,
  savePrintOptions,
} from "./print-options.js";
import { chooseLook, countPages, createMeasuringBench, createSongPaper } from "./song-paper.js";

/** Marge de 12 mm pour 186 mm imprimés. */
const MARGIN_RATIO = 12 / 186;
const PREVIEW_WIDTH = 460;
const A4 = { long: 297, short: 210 };
const PRINT_DELAY = 80;
const NUMBERS = ["co", "pg"];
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
  if (!song.ltx || !hasGrid(song)) refs.content.remove();
  if (!song.ltx) refs.chords.remove();
  refs.close.addEventListener("click", close);
  bindOptions();
  refs.smaller.addEventListener("click", () => resize(-1));
  refs.larger.addEventListener("click", () => resize(1));
  refs.print.addEventListener("click", () => printSong(song, options, look));
  requestAnimationFrame(draw);

  function bindOptions() {
    const buttons = [...refs.dialog.querySelectorAll("[data-option]")];
    const markChosen = () => {
      for (const { classList, dataset } of buttons) {
        classList.toggle("on", String(options[dataset.option]) === dataset.value);
      }
    };
    markChosen();
    for (const button of buttons) {
      button.addEventListener("click", () => {
        const { option, value } = button.dataset;
        options[option] = NUMBERS.includes(option) ? Number(value) : value;
        if (option === "pg") options.dz = 0;
        markChosen();
        draw();
      });
    }
    for (const input of refs.dialog.querySelectorAll("[data-check]")) {
      input.checked = Boolean(options[input.dataset.check]);
      input.addEventListener("change", () => {
        options[input.dataset.check] = input.checked;
        draw();
      });
    }
  }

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
  document.querySelector(".print-output")?.remove();
  const output = document.createElement("div");
  output.className = "print-output";
  setCssVariables(output, { "--paper-width": `${getPageSize(options).width}px` });
  output.append(
    createPageRule(options),
    createSongPaper(song, options, { ...look, heightMargin: PRINT_HEIGHT_MARGIN }),
  );
  document.body.append(output);
  document.body.classList.add("is-printing-song");
  const finish = () => document.body.classList.remove("is-printing-song");
  window.addEventListener("afterprint", finish, { once: true });
  setTimeout(() => {
    try {
      window.print();
    } catch {
      notify("Impression impossible sur cet appareil.");
    }
  }, PRINT_DELAY);
}

/** Orientation de la feuille : une règle « @page » ne peut pas dépendre d'une classe. */
function createPageRule({ or: orientation }) {
  const rule = document.createElement("style");
  const name = orientation === LANDSCAPE ? "landscape" : "portrait";
  rule.textContent = `@page { size: A4 ${name}; margin: 12mm; }`;
  return rule;
}
