/** Pages du Live : la setlist, et une page par chanson, morceau ou suite. */
import { createInstrumentBadges } from "../../../shared/instruments/badges.js";
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { createLiveContent } from "../../../bridges/live-view.js";
import { describeItems, getItemColor, HEADING, SONG } from "../setlist-items.js";
import { render } from "../templates.js";
import { describePlayedKeys, getFullName, getShownName, hidesOtherTunes } from "./live-names.js";
import { liveSettings } from "./live-settings.js";

const GRID_RATIO = 0.85;
const SET = "s";
const TUNE = "m";

/** `next` : le titre qui suit dans la setlist, s'il y en a un. */
export function createTitlePage(title, next) {
  const { refs } = render("live-page");
  refs.page.classList.toggle("is-set", title.item.k !== SONG);
  refs.content.append(
    createTitle(title),
    ...createLiveContent(title, {
      gridSize: Math.round(liveSettings.textSize * GRID_RATIO),
      isFixedWidth: liveSettings.isFixedWidth,
      redraw() {},
    }),
    createEnd(next),
  );
  return refs.page;
}

function createEnd(next) {
  if (!next) return render("live-end").content;
  const { content, refs } = render("live-next");
  refs.name.textContent = getShownName(next.line);
  return content;
}

/** `coming` : positions des titres à jouer maintenant ; `next` : celui qui s'ouvrira ensuite. */
export function createSummaryPage(setlist, { coming, next }) {
  const { refs } = render("live-page");
  refs.page.classList.add("live-summary");
  const firstComing = coming.length ? Math.min(...coming) : Infinity;
  let position = -1;
  describeItems(setlist).forEach((line, index) => {
    if (line.k === HEADING) {
      refs.content.append(createHeading(line));
      return;
    }
    position += 1;
    const title = position;
    const element = createSummaryLine(setlist.items[index], line);
    element.classList.toggle("is-coming", coming.includes(title));
    element.classList.toggle("is-played", title < firstComing);
    element.classList.toggle("is-next", title === next);
    element.dataset.title = title;
    refs.content.append(element);
  });
  return refs.page;
}

function createHeading(line) {
  const { content, refs } = render("live-heading");
  refs.title.textContent = getFullName(line);
  fillRemark(refs.remark, line);
  return content;
}

function createSummaryLine(item, line) {
  const { refs } = render("live-line");
  setCssVariables(refs.line, { "--item-color": getItemColor(item) });
  refs.number.textContent = line.num;
  refs.title.textContent = getShownName(line);
  setTextOrRemove(refs.tag, line.tag);
  setTextOrRemove(refs.detail, item.k !== SET && !hidesOtherTunes(line) && line.sub);
  // Le détail d'un morceau seul est déjà sa tonalité.
  setTextOrRemove(refs.keys, item.k !== TUNE && describePlayedKeys(line));
  fillInstruments(refs.instruments, line);
  fillRemark(refs.remark, line);
  return refs.line;
}

function fillInstruments(holder, { musicians }) {
  if (musicians) holder.append(createInstrumentBadges(musicians));
  else holder.remove();
}

/** Qui chante ou joue, et la remarque. */
function fillRemark(holder, { who, txt, ownText }) {
  const text = [who, txt, ownText].filter(Boolean).join(" / ");
  if (!text) {
    holder.remove();
    return;
  }
  const { content, refs } = render("live-remark");
  refs.remark.textContent = text;
  holder.replaceWith(content);
}

function createTitle({ item, line }) {
  const { content, refs } = render("live-title");
  setCssVariables(refs.heading, { "--item-color": getItemColor(item) });
  refs.number.textContent = line.num;
  refs.title.textContent = getShownName(line);
  setTextOrRemove(refs.tag, line.tag);
  setTextOrRemove(refs.artist, item.k === SONG && line.sub);
  setTextOrRemove(refs.keys, item.k !== SONG && describePlayedKeys(line));
  fillInstruments(refs.instruments, line);
  fillRemark(refs.remark, line);
  return content;
}
