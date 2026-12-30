/**
 * Imprimer une partition : réglages, aperçu, impression.
 *
 * Réglages gardés : sz (taille des notes), mp (mesures par ligne : auto ou un nombre), or (p ou l :
 * portrait, paysage), sp (écart des portées), hd (détails), ch (accords), abc (texte ABC),
 * dg (diagrammes d'accords : voir score-diagrams.js).
 */
import { loadTemplates, openDialog } from "../../../shared/dom.js";
import { displayTitle, findTune, stopPlayback, translate } from "../../../bridges/common.js";
import { bindPrintOptions, printPage } from "../../../shared/print/print.js";
import { readSetting, writeSetting } from "../../../shared/storage.js";
import { createInstrumentSelect, setInstrument } from "../../../bridges/diagrams.js";
import { hasWrittenChords } from "../../../shared/music/written-chords.js";
import { NONE, ON_SCORE } from "../score-diagrams.js";
import { createScorePaper, getPaperWidth, isLandscape } from "./paper.js";
import html from "./print.html";

const render = loadTemplates(html);
const KEY = "tc_print";
const DEFAULTS = { sz: 1, mp: "auto", or: "p", sp: "n", hd: true, ch: true, abc: false, dg: NONE };

/** `subject` : numéro d'un morceau, ou `{ title, comp, arrange }` pour la partition d'une chanson. */
export function openPrintDialog(subject, shownAbc) {
  const tune = typeof subject === "object" ? subject : findTune(subject);
  const source = String(shownAbc || tune?.abc || "").replace(/\r/g, "");
  if (!tune || !source) return;
  stopPlayback();
  const options = { ...DEFAULTS, ...readSetting(KEY, {}) };
  const { refs } = render("print-score");
  const close = openDialog(refs.dialog);
  refs.title.textContent = `🖨 ${translate("Imprimer")} · ${displayTitle(tune.title)}`;
  refs.close.addEventListener("click", close);

  if (!hasWrittenChords(source)) refs.diagrams.remove();
  const instrument = createInstrumentSelect();
  instrument.addEventListener("change", () => {
    setInstrument(instrument.value);
    drawPreview();
  });
  refs.instrument.append(instrument);

  const drawPreview = () => {
    writeSetting(KEY, options);
    refs.instrument.hidden = options.dg === NONE;
    refs.preview.classList.toggle("is-landscape", isLandscape(options));
    const paper = createScorePaper(tune, source, options);
    refs.preview.replaceChildren(...paper.nodes);
    paper.draw();
  };
  // Sur la partition, un diagramme se lit avec le nom de son accord.
  const updateOptions = bindPrintOptions(refs.dialog, options, (changed) => {
    if (changed === "dg" && options.dg === ON_SCORE) options.ch = true;
    if (changed === "ch" && !options.ch && options.dg === ON_SCORE) options.dg = NONE;
    updateOptions();
    drawPreview();
  });
  refs.print.addEventListener("click", () => {
    const paper = createScorePaper(tune, source, options);
    const page = document.createElement("div");
    page.className = "printed-score";
    page.dataset.abcv = "sc";
    page.append(...paper.nodes);
    printPage([page], { isLandscape: isLandscape(options), width: getPaperWidth(options) });
    paper.draw();
  });
  requestAnimationFrame(drawPreview);
}
