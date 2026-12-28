/** Setlist en plein écran, pour la lire de loin. C'est aussi ce que l'appareil imprime. */
import { createInstrumentBadges } from "../../shared/instruments/badges.js";
import { openDialog, setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { createTransition, hasTransition } from "../../shared/transition/transition.js";
import { describeEvent, describeItems, getPresenterColors } from "../../bridges/setlists.js";
import { NOTE } from "./items.js";
import { exportPdf } from "./share.js";
import { render } from "./templates.js";

const TEXT_SIZE = { min: 12, max: 60, step: 2 };
let textSize = 24;

export function openFullScreen(setlist) {
  const { refs } = render("full-screen");
  const close = openDialog(refs.screen);
  const getColor = getPresenterColors(setlist);
  refs.name.textContent = setlist.name;
  setTextOrRemove(refs.event, describeEvent(setlist));
  refs.lines.append(...describeItems(setlist).flatMap((line) => createLine(line, getColor)));
  resize(0);

  function resize(change) {
    textSize = Math.min(TEXT_SIZE.max, Math.max(TEXT_SIZE.min, textSize + change));
    setCssVariables(refs.page, { "--text-size": `${textSize}px` });
  }
  refs.smaller.addEventListener("click", () => resize(-TEXT_SIZE.step));
  refs.bigger.addEventListener("click", () => resize(TEXT_SIZE.step));
  refs.exportPdf.addEventListener("click", () => exportPdf(setlist));
  refs.close.addEventListener("click", close);
}

/** L'enchaînement et qui présente s'écrivent entre les deux titres. */
function createLine(line, getColor) {
  const isNote = line.k === NOTE;
  const { content, refs } = render(isNote ? "page-note" : "page-line");
  if (!isNote) refs.number.textContent = `${line.num}.`;
  if (!isNote && line.musicians) {
    refs.instruments.append(createInstrumentBadges(line.musicians));
  }
  refs.title.textContent = line.title;
  return hasTransition(line) ? [createTransition(line, getColor), content] : [content];
}
