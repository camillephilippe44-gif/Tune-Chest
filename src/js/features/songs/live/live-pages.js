/** Pages du Live : la setlist, et une page par chanson, morceau ou suite. */
import { createInstrumentBadges } from "../../../shared/instruments/badges.js";
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { formatDuration } from "../../../shared/duration/duration.js";
import { createLiveContent } from "../../../bridges/live-view.js";
import * as heads from "../../../services/my-heads.js";
import { getTitleKey } from "../../../services/my-practice.js";
import { describeItems, getItemColor, HEADING, SONG } from "../setlist-items.js";
import { render } from "../templates.js";
import { describePlayedKeys, getFullName, getShownName, hidesOtherTunes } from "./live-names.js";
import { liveSettings } from "./live-settings.js";

const SET = "s";
const TUNE = "m";

/** `next` : le titre qui suit dans la setlist, s'il y en a un. */
export function createTitlePage(title, next) {
  const { refs } = render("live-page");
  refs.page.classList.toggle("is-set", title.item.k !== SONG);
  const { content, refs: parts } = render("live-body");
  const { isFixedWidth } = liveSettings;
  parts.body.append(...createLiveContent(title, { isFixedWidth, redraw() {} }));
  const heading = createTitle(title);
  // Tonalité et capo se lisent à côté du nom : une ligne de plus pour les paroles.
  const controls = parts.body.querySelector(":scope > .song-controls");
  if (controls) heading.querySelector(".live-title-lines").append(controls);
  refs.content.append(heading, content);
  if (heads.isInHead(heads.ON_PAGE, heads.NEXT, getTitleKey(title.item)))
    refs.content.append(createEnd(next));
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

/** Ce que j'ai choisi de lire à cet endroit : `has(part)`. Une partie de setlist : comme les autres. */
const readChoice = (place, item) => (part) =>
  heads.isInHead(place, part, item && getTitleKey(item));

function createHeading(line) {
  const { content, refs } = render("live-heading");
  refs.title.textContent = getFullName(line);
  fillRemark(refs.remark, line, readChoice(heads.IN_SETLIST));
  return content;
}

function createSummaryLine(item, line) {
  const has = readChoice(heads.IN_SETLIST, item);
  const { refs } = render("live-line");
  setCssVariables(refs.line, { "--item-color": getItemColor(item) });
  refs.number.textContent = line.num;
  refs.title.textContent = getShownName(line);
  setTextOrRemove(refs.detail, describeDetail(item, line, has));
  fillFacts(refs, { item, line, has });
  return refs.line;
}

/** Les morceaux d'une suite, qui chante, ou la tonalité d'un morceau seul. */
function describeDetail(item, line, has) {
  if (item.k === SONG) return describeSinging(line, has);
  if (item.k === SET || hidesOtherTunes(line)) return "";
  return (has(heads.TUNES) || (item.k === TUNE && has(heads.KEYS))) && line.sub;
}
const describeSinging = ({ singer, artist }, has) =>
  [has(heads.SINGER) && singer, has(heads.ARTIST) && artist].filter(Boolean).join(" · ");

function createTitle({ item, line }) {
  const has = readChoice(heads.ON_PAGE, item);
  const { content, refs } = render("live-title");
  setCssVariables(refs.heading, { "--item-color": getItemColor(item) });
  setTextOrRemove(refs.number, has(heads.NUMBER) && line.num);
  refs.title.textContent = getShownName(line);
  setTextOrRemove(refs.artist, item.k === SONG && describeSinging(line, has));
  fillFacts(refs, { item, line, has });
  if (!refs.facts.childElementCount) refs.facts.remove();
  return content;
}

/** Ce qui se lit de la même façon dans la setlist et en haut d'une page. */
function fillFacts(refs, { item, line, has }) {
  setTextOrRemove(refs.tag, has(heads.RHYTHM) && line.tag);
  setTextOrRemove(refs.duration, has(heads.DURATION) && formatDuration(line.duration));
  // Dans la setlist, le détail d'un morceau seul est déjà sa tonalité.
  const isWritten = item.k === TUNE && Boolean(refs.detail?.textContent);
  const choice = { showsKeys: has(heads.KEYS), showsCapos: has(heads.CAPOS) };
  setTextOrRemove(refs.keys, !isWritten && describePlayedKeys(line, choice));
  if (has(heads.INSTRUMENTS) && line.musicians) {
    refs.instruments.append(createInstrumentBadges(line.musicians));
  } else refs.instruments.remove();
  fillRemark(refs.remark, line, has);
}

/** Qui présente, et les remarques. */
function fillRemark(holder, line, has) {
  const who = [has(heads.CHAINED) && line.chained, has(heads.PRESENTER) && line.presenter];
  const text = [
    who.filter(Boolean).join(" + "),
    has(heads.REMARK) && line.txt,
    has(heads.REMINDER) && line.ownText,
  ]
    .filter(Boolean)
    .join(" / ");
  if (!text) {
    holder.remove();
    return;
  }
  const { content, refs } = render("live-remark");
  refs.remark.textContent = text;
  holder.replaceWith(content);
}
