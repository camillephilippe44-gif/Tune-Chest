/** Page d'une setlist : la même en plein écran, à l'impression et en PDF. */
import { createInstrumentBadges } from "../../shared/instruments/badges.js";
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { readSetting, writeSetting } from "../../shared/storage.js";
import { createTitleParts } from "../../shared/title-parts/title-parts.js";
import { createTransition, hasTransition } from "../../shared/transition/transition.js";
import {
  describeEvent,
  describeItems,
  getMusicianFirstName,
  getPresenterColors,
} from "../../bridges/setlists.js";
import { NOTE } from "./items.js";
import { render } from "./templates.js";

const TEXT_SIZE = { min: 12, max: 60, step: 2 };
let textSize = 24;
const STORAGE_KEY = "tc_slfs";
/** `key` : tonalités affichées ; `capo` : capos affichés. */
const shown = readSetting(STORAGE_KEY, {});

export function createPage(setlist) {
  const { refs } = render("setlist-page");
  const getColor = getPresenterColors(setlist);
  refs.name.textContent = setlist.name;
  setTextOrRemove(refs.event, describeEvent(setlist));
  refs.lines.append(...describeItems(setlist).flatMap((line) => createLine(line, getColor)));
  setCssVariables(refs.page, { "--text-size": `${textSize}px` });
  return refs.page;
}

/** Taille des titres, sans toucher aux pastilles ; `steps` : crans en plus ou en moins. */
export function changeTextSize(steps) {
  const wanted = textSize + steps * TEXT_SIZE.step;
  textSize = Math.min(TEXT_SIZE.max, Math.max(TEXT_SIZE.min, wanted));
}

/** Bouton « Tonalités » ou « Capos ». Chacun choisit pour lui ; gardé sur l'appareil. */
export function mountShownChoice(button, name, onChange) {
  const show = () => {
    button.classList.toggle("on", Boolean(shown[name]));
    button.ariaPressed = String(Boolean(shown[name]));
  };
  show();
  button.addEventListener("click", () => {
    shown[name] = shown[name] ? 0 : 1;
    writeSetting(STORAGE_KEY, shown);
    show();
    onChange();
  });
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
