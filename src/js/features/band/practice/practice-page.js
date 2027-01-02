/** Onglet « Réviser » du groupe : reprendre, une setlist, un set ou une chanson. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { getMark, getTitleKey, KNOWN, TO_REVIEW } from "../../../services/my-practice.js";
import { listCeilidhSetlists } from "../../../bridges/ceilidh.js";
import { normalizeTitle } from "../../../bridges/common.js";
import { findLastPractice, practiseSetlist, practiseTitles } from "../../../bridges/practice.js";
import { describeItems, getItemColor } from "../../../bridges/setlists.js";
import { getCurrentDay } from "../agenda/events.js";
import { isInReserve } from "../repertoire/reserve.js";
import { getSetName } from "../repertoire/sets.js";
import { sortSetlists } from "../setlists/versions.js";
import { createMessage, render } from "../templates.js";

const HEADING = "t";
/** Les derniers suffisent le plus souvent. */
const SHOWN_CEILIDHS = 3;
const NOTHING = "Ajoute d’abord des suites ou des chansons dans le répertoire du groupe.";
const NOT_FOUND = "Aucun titre trouvé.";
const MARKS = { [KNOWN]: "✅", [TO_REVIEW]: "🔁" };

/** Éléments comme dans une setlist, avec leur nom. */
export const toSetTitle = (band, set) => ({
  item: { k: "z", z: set.id },
  name: getSetName(band, set),
  isInReserve: isInReserve(set),
});
export const toSongTitle = (song) => ({
  item: { k: "c", sid: song.id, title: song.title, sub: song.sub, ty: song.ty, r: song.r },
  name: song.title,
  isInReserve: isInReserve(song),
});

export function createPracticePage(band, refresh) {
  const { content, refs } = render("practice-home");
  const titles = [
    ...band.zs.map((set) => toSetTitle(band, set)),
    ...band.songs.map(toSongTitle),
  ].sort((a, b) => a.name.localeCompare(b.name));
  if (!titles.length) return createMessage(NOTHING);
  const options = { onClose: refresh };
  mountLast(refs, options);
  mountToReview();
  const setlists = sortSetlists(band.sls, getCurrentDay()).upcoming.filter(hasTitles);
  if (setlists.length) refs.setlists.append(...setlists.map(createSetlistRow));
  else refs.setlistsPart.remove();
  mountCeilidhs();
  refs.search.addEventListener("input", draw);
  draw();
  return content;

  function mountToReview() {
    const marked = titles.filter(({ item }) => getMark(getTitleKey(item)) === TO_REVIEW);
    if (!marked.length) {
      refs.toReview.remove();
      return;
    }
    refs.toReview.textContent = `🔁 À revoir (${marked.length})`;
    refs.toReview.addEventListener("click", () =>
      practiseTitles(
        "À revoir",
        marked.map(({ item }) => item),
        options,
      ),
    );
  }

  function mountCeilidhs() {
    const programs = listCeilidhSetlists();
    const show = (shown) => refs.ceilidhs.replaceChildren(...shown.map(createSetlistRow));
    if (!programs.length) refs.ceilidhPart.remove();
    if (programs.length <= SHOWN_CEILIDHS) refs.moreCeilidhs.remove();
    show(programs.slice(0, SHOWN_CEILIDHS));
    refs.moreCeilidhs.addEventListener("click", () => {
      refs.moreCeilidhs.remove();
      show(programs);
    });
  }

  function createSetlistRow(setlist) {
    const items = setlist.items.filter(({ k: kind }) => kind !== HEADING);
    const known = items.filter((item) => getMark(getTitleKey(item)) === KNOWN).length;
    return createRow({
      name: setlist.name,
      detail: known ? `${known} / ${items.length} sus` : `${items.length} titres`,
      onOpen: () => practiseSetlist(setlist, options),
    });
  }

  /** En réserve : seulement si on le cherche. */
  function draw() {
    const text = normalizeTitle(refs.search.value);
    const found = titles.filter(({ name, isInReserve: isKept }) =>
      text ? normalizeTitle(name).includes(text) : !isKept,
    );
    refs.titles.replaceChildren(...found.map(createTitleRow));
    if (!found.length) refs.titles.append(createMessage(NOT_FOUND));
  }

  function createTitleRow({ item, name }) {
    const [{ sub, tag }] = describeItems({ items: [item] });
    return createRow({
      name,
      detail: sub || tag,
      mark: MARKS[getMark(getTitleKey(item))],
      color: getItemColor(item),
      onOpen: () => practiseTitles(name, [item], options),
    });
  }
}

const hasTitles = ({ items }) => items.some(({ k: kind }) => kind !== HEADING);

function mountLast(refs, options) {
  const last = findLastPractice();
  if (!last) {
    refs.last.remove();
    return;
  }
  refs.lastName.textContent = [last.name, last.title].filter(Boolean).join(" · ");
  refs.last.addEventListener("click", () => last.resume(options));
}

function createRow({ name, detail, mark, color, onOpen }) {
  const { row, ...refs } = render("practice-row").refs;
  refs.name.textContent = name;
  setTextOrRemove(refs.detail, detail);
  setTextOrRemove(refs.mark, mark);
  if (color) setCssVariables(row, { "--item-color": color });
  row.addEventListener("click", onOpen);
  return row;
}
