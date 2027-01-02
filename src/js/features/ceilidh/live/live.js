/**
 * Un programme dans la scène du Live, une page par figure ou par set. En la quittant, on arrive au
 * plein écran, à la figure que l'on jouait : c'est là qu'on la corrige.
 */
import { createLiveOpening } from "../../../bridges/live-view.js";
import { openLiveProgram } from "../../../bridges/setlists.js";
import { getOpeningAbc } from "../../../bridges/tune.js";
import { displayTitle } from "../../../bridges/common.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { readSettingText, writeSettingText } from "../../../shared/storage.js";
import { isStageDark } from "../../../shared/stage-theme.js";
import { getItemTune } from "../model/items.js";
import { render } from "../templates.js";
import { describeTune, findTitle, getPlace, listLines, listTunes } from "./titles.js";

const PAGE_KEY = "tc_klp";
const BY_SET = "set";
export const isBySet = () => readSettingText(PAGE_KEY) === BY_SET;
export const choosePages = (bySet) => writeSettingText(PAGE_KEY, bySet ? BY_SET : "");

/** `place` : où reprendre, ou rien ; `onLeave(place)` : celle où l'on s'est arrêté. */
export function startCeilidhLive(part, { place = null, onLeave }) {
  const bySet = isBySet();
  let reached = place;
  const title = place ? findTitle(part, bySet, place) : -1;
  openLiveProgram(listLines(part, { isBySet: bySet, createBody }), {
    isDark: isStageDark(),
    place: title < 0 ? null : { title, isOnSummary: false },
    onMove(at) {
      reached = getPlace(part, bySet, at.title) || null;
    },
    onLeave: () => onLeave(reached),
  });
}

const createBody = (figures) => figures.flatMap(createFigure);

/** Le nom d'une figure reste avec son premier morceau, d'une colonne à l'autre. */
function createFigure({ figure, name }) {
  const tunes = listTunes(figure);
  const blocks = tunes.length ? tunes.map(createTune) : [createEmpty()];
  if (name) {
    const { figure: heading } = render("live-figure").refs;
    heading.textContent = [name, figure.n].filter(Boolean).join(" — ");
    blocks[0].prepend(heading);
  }
  return blocks;
}

const createEmpty = () => render("live-empty").refs.block;

function createTune(described) {
  const { item, tune } = described;
  const { refs } = render("live-opening");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = describeTune(described);
  setTextOrRemove(refs.remark, item.n);
  const owned = getItemTune(item);
  refs.score.replaceWith(owned?.abc ? createLiveOpening(getOpeningAbc(owned)) : "");
  return refs.block;
}
