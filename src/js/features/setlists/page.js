/** Page d'une setlist : la même en plein écran, à l'impression et en PDF. */
import { createInstrumentBadges } from "../../shared/instruments/badges.js";
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { createTitleParts } from "../../shared/title-parts/title-parts.js";
import { createTransition, hasTransition } from "../../shared/transition/transition.js";
import {
  describeEvent,
  describeItems,
  getMusicianFirstName,
  getPresenterColors,
} from "../../bridges/setlists.js";
import { FIRST_TUNE, ONE_LINE, shown } from "./display.js";
import { NOTE } from "./items.js";
import { cutTitles } from "./one-line.js";
import { render } from "./templates.js";

const TEXT_SIZE = { min: 12, max: 60, step: 2 };
let textSize = 24;

export function createPage(setlist) {
  const { refs } = render("setlist-page");
  const getColor = getPresenterColors(setlist);
  refs.name.textContent = setlist.name;
  setTextOrRemove(refs.event, describeEvent(setlist));
  refs.lines.append(...describeItems(setlist).flatMap((line) => createLine(line, getColor)));
  refs.page.classList.toggle("is-one-line", shown.names === ONE_LINE);
  setCssVariables(refs.page, { "--text-size": `${textSize}px` });
  return refs.page;
}

/** Taille des titres, sans toucher aux pastilles ; `steps` : crans en plus ou en moins. */
export function changeTextSize(steps) {
  const wanted = textSize + steps * TEXT_SIZE.step;
  textSize = Math.min(TEXT_SIZE.max, Math.max(TEXT_SIZE.min, wanted));
}

/** Quand la page est à l'écran : une ligne par titre, si c'est ce qu'on a choisi. */
export function fitPage(page) {
  if (shown.names === ONE_LINE) cutTitles(page);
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
  const { songKey, subParts } = line;
  const isFirstOnly = shown.names === FIRST_TUNE;
  const titleParts = isFirstOnly ? line.titleParts?.slice(0, 1) : line.titleParts;
  const named = titleParts || (songKey && [{ title: line.title, ...songKey }]);
  const listed = listShown(named);
  const text = titleParts ? joinTitles(titleParts) : line.title;
  title.append(listed ? createTitleParts(listed) : text);
  const others = !named && !isFirstOnly && listShown(subParts);
  if (others) parts.append(createTitleParts(others));
  else parts?.remove();
}
const joinTitles = (parts) => parts.map(({ title }) => title).join(" / ");

/** Les morceaux avec ce qui est affiché, ou `null` s'il n'y a rien à ajouter au titre. */
function listShown(parts) {
  const listed = (parts || []).map(({ title, key, capo }) => ({
    title,
    key: shown.key ? key : "",
    capo: shown.capo ? capo : 0,
  }));
  return listed.some(({ key, capo }) => key || capo) ? listed : null;
}
