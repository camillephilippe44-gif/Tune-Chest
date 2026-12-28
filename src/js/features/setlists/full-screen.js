/** Setlist en plein écran, pour la lire de loin. C'est aussi ce que l'appareil imprime. */
import { createInstrumentBadges } from "../../shared/instruments/badges.js";
import { openDialog, setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { readSetting, writeSetting } from "../../shared/storage.js";
import { createTitleParts } from "../../shared/title-parts/title-parts.js";
import { createTransition, hasTransition } from "../../shared/transition/transition.js";
import {
  canUseCapoInSetlist,
  describeEvent,
  describeItems,
  getMusicianFirstName,
  getPresenterColors,
  loadMusicianFirstNames,
} from "../../bridges/setlists.js";
import { NOTE } from "./items.js";
import { exportPdf } from "./share.js";
import { render } from "./templates.js";

const TEXT_SIZE = { min: 12, max: 60, step: 2 };
let textSize = 24;
const STORAGE_KEY = "tc_slfs";
/** `key` : tonalités affichées ; `capo` : capos affichés. */
const shown = readSetting(STORAGE_KEY, {});

export function openFullScreen(setlist) {
  const { refs } = render("full-screen");
  const close = openDialog(refs.screen);
  const getColor = getPresenterColors(setlist);
  refs.name.textContent = setlist.name;
  setTextOrRemove(refs.event, describeEvent(setlist));
  drawLines();
  mountChoice(refs.keys, "key");
  if (canUseCapoInSetlist(setlist)) mountChoice(refs.capos, "capo");
  else refs.capos.remove();
  resize(0);
  loadMusicianFirstNames(setlist).then((hasChanged) => {
    if (hasChanged && refs.screen.isConnected) drawLines();
  });

  function drawLines() {
    const lines = describeItems(setlist);
    refs.lines.replaceChildren(...lines.flatMap((line) => createLine(line, getColor)));
  }

  /** Chacun choisit pour lui ; gardé sur l'appareil. */
  function mountChoice(button, name) {
    const show = () => {
      button.classList.toggle("on", Boolean(shown[name]));
      button.ariaPressed = String(Boolean(shown[name]));
    };
    show();
    button.addEventListener("click", () => {
      shown[name] = shown[name] ? 0 : 1;
      writeSetting(STORAGE_KEY, shown);
      show();
      drawLines();
    });
  }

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
  fillTitle(refs, line);
  return hasTransition(line)
    ? [createTransition(line, getColor, getMusicianFirstName), content]
    : [content];
}

/** Sous chaque morceau ou chanson, ce qu'on a choisi de voir : tonalité jouée, capo. */
function fillTitle({ title, parts }, line) {
  const { titleParts, songKey, subParts } = line;
  const named = titleParts || (songKey && [{ title: line.title, ...songKey }]);
  const listed = listShown(named);
  title.append(listed ? createTitleParts(listed) : line.title);
  const others = !named && listShown(subParts);
  if (others) parts.append(createTitleParts(others));
  else parts?.remove();
}

/** Les morceaux avec ce qui est affiché, ou `null` s'il n'y a rien à ajouter au titre. */
function listShown(parts) {
  const listed = (parts || []).map(({ title, key, capo }) => ({
    title,
    key: shown.key ? key : "",
    capo: shown.capo ? capo : 0,
  }));
  return listed.some(({ key, capo }) => key || capo) ? listed : null;
}
