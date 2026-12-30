/** Pages du Live : sommaire, une page par chanson, morceau ou suite. */
import { createInstrumentBadges } from "../../../shared/instruments/badges.js";
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { translate } from "../../../bridges/common.js";
import { createLiveContent, openLiveChoice } from "../../../bridges/live-view.js";
import { DELETED_SET, describeItems, getItemColor, HEADING, SONG } from "../setlist-items.js";
import { render } from "../templates.js";
import { liveSettings } from "./live-settings.js";

const GRID_RATIO = 0.85;
const SET = "s";

/** Une page par titre : `{ item, line }`. Le sommaire, en premier, n'en a pas. */
export function listPages(setlist) {
  const lines = describeItems(setlist);
  const pages = setlist.items
    .map((item, index) => ({ item, line: lines[index] }))
    .filter(({ item }) => item.k !== HEADING);
  return [{ item: null, line: null }, ...pages];
}

/** `goToPage(index)` : une ligne du sommaire a été touchée. `redraw` : ce qu'on voit a changé. */
export function createPage(setlist, pages, index, { goToPage, redraw }) {
  const { content, refs } = render("live-page");
  const { item, line } = pages[index];
  if (!item) {
    refs.content.append(createSummary(setlist, goToPage));
    return content;
  }
  const title = { item, setlist, name: getTitle(line) };
  const heading = createTitle(item, line);
  heading.refs.choose.addEventListener("click", () => openLiveChoice(title, redraw));
  refs.content.append(
    heading.content,
    ...createLiveContent(title, {
      gridSize: Math.round(liveSettings.textSize * GRID_RATIO),
      isFixedWidth: liveSettings.isFixedWidth,
      redraw,
    }),
    createNext(pages[index + 1]),
  );
  return content;
}

const getTitle = ({ title }) => (title === DELETED_SET ? translate(title) : title);

function createSummary(setlist, goToPage) {
  const { content, refs } = render("live-summary");
  let page = 0;
  describeItems(setlist).forEach((line, index) => {
    if (line.k === HEADING) {
      refs.lines.append(createHeading(line));
      return;
    }
    page += 1;
    refs.lines.append(createSummaryLine(setlist.items[index], line, page, goToPage));
  });
  return content;
}

function createHeading(line) {
  const { content, refs } = render("live-heading");
  refs.title.textContent = getTitle(line);
  fillRemark(refs.remark, line);
  return content;
}

function createSummaryLine(item, line, page, goToPage) {
  const { content, refs } = render("live-line");
  setCssVariables(refs.line, { "--item-color": getItemColor(item) });
  refs.number.textContent = line.num;
  refs.title.textContent = getTitle(line);
  setTextOrRemove(refs.tag, line.tag);
  setTextOrRemove(refs.detail, item.k !== SET && line.sub);
  fillInstruments(refs.instruments, line);
  fillRemark(refs.remark, line);
  refs.line.addEventListener("click", () => goToPage(page));
  return content;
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

function createTitle(item, line) {
  const template = render("live-title");
  const { refs } = template;
  setCssVariables(refs.heading, { "--item-color": getItemColor(item) });
  refs.title.textContent = getTitle(line);
  setTextOrRemove(refs.tag, line.tag);
  setTextOrRemove(refs.artist, item.k === SONG && line.sub);
  fillInstruments(refs.instruments, line);
  fillRemark(refs.remark, line);
  return template;
}

function createNext(page) {
  if (!page) return render("live-end").content;
  const { content, refs } = render("live-next");
  refs.title.textContent = getTitle(page.line);
  return content;
}
