/** Bouton ＋ d'une setlist : sets et chansons du groupe, ou un morceau cherché partout. */
import { openDialog, setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { getTunes, normalizeTitle, saveData } from "../../../bridges/common.js";
import { getItemColor, rhythmColor } from "../../../bridges/setlists.js";
import { createRandomId } from "../../../shared/ids.js";
import { addSetlistNote } from "../../../bridges/band.js";
import { loadCatalogs } from "../repertoire/catalogs.js";
import {
  describeTune,
  MAX_SHOWN,
  MAX_WITH_DATABASES,
  mergeTunes,
  mountDatabases,
} from "../repertoire/everywhere.js";
import { CURRENT, isInReserve, keepPlace, RESERVE } from "../repertoire/reserve.js";
import { addBandTune, getSetName, getSetRhythm, listSetTitles } from "../repertoire/sets.js";
import { createHeading } from "../repertoire/title-heading.js";
import { BY_NAME, isOrder, SETS, SONGS, sortTitles, TUNES } from "../repertoire/title-order.js";
import { updateView, view } from "../store.js";
import { createMessage, render } from "../templates.js";

const LISTS = { [SETS]: listSets, [SONGS]: listSongs };

/**
 * `edited` : la setlist ou la proposition qui reçoit les titres. Sets et chansons viennent du
 * répertoire, ensemble ou non ; les morceaux se cherchent partout, et rejoignent le répertoire.
 */
export function openRepertoirePicker(band, edited, onClose) {
  const { refs } = render("repertoire-picker");
  const close = openDialog(refs.dialog, onClose);
  let shownKinds = readShownKinds(band);
  const collections = [getTunes()];
  const isForTunes = () => shownKinds.includes(TUNES);
  const searchDatabases = mountDatabases(refs, (tune) => addTune(tune));
  const drawDatabases = (options) =>
    searchDatabases(isForTunes() ? refs.search.value : "", options);

  refs.order.value = isOrder(view.po) ? view.po : BY_NAME;
  refs.order.addEventListener("change", () => {
    updateView({ po: refs.order.value });
    draw();
  });
  const buttons = [...refs.kinds.querySelectorAll("[data-kind]")];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      shownKinds = toggleKind(shownKinds, button.dataset.kind);
      updateView({ pk: shownKinds });
      draw();
      drawDatabases();
    });
  }
  refs.search.addEventListener("input", () => {
    draw();
    drawDatabases({ isTyping: true });
  });
  refs.close.addEventListener("click", close);
  refs.done.addEventListener("click", close);
  refs.note.addEventListener("click", () => {
    close();
    addSetlistNote(edited, onClose);
  });
  draw();
  drawDatabases();
  addMemberCollections();

  async function addMemberCollections() {
    const catalogs = await loadCatalogs(band).catch(() => []);
    collections.push(...catalogs.map(({ catalog }) => catalog?.tunes || []));
    if (isForTunes() && refs.dialog.isConnected) draw();
  }

  function draw() {
    for (const button of buttons) {
      const isShown = shownKinds.includes(button.dataset.kind);
      button.classList.toggle("on", isShown);
      button.ariaPressed = String(isShown);
    }
    refs.order.hidden = isForTunes();
    const text = normalizeTitle(refs.search.value);
    const titles = isForTunes()
      ? mergeTunes([band.rt, ...collections]).map((tune) => describeTuneChoice(band, tune))
      : shownKinds.flatMap((kind) => LISTS[kind](band));
    const choices = titles.filter(({ title, details }) =>
      normalizeTitle(`${title} ${details || ""}`).includes(text),
    );
    const sort = (list) => sortTitles(list, isForTunes() ? BY_NAME : refs.order.value);
    const inReserve = keepPlace(choices, RESERVE);
    const sorted = sort(keepPlace(choices, CURRENT));
    if (inReserve.length) sorted.push({ group: RESERVE }, ...sort(inReserve));
    const limit = isForTunes() && text ? MAX_WITH_DATABASES : MAX_SHOWN;
    refs.choices.replaceChildren(...sorted.slice(0, limit).map(createRow));
    if (!choices.length && !(isForTunes() && text)) {
      refs.choices.append(createMessage("Rien à afficher ici."));
    }
  }

  function createRow(row) {
    return row.group ? createHeading(row.group) : createChoice(row);
  }

  function createChoice({ title, details, color, item, tune }) {
    const { content, refs: row } = render("found-tune");
    const isPresent = item && edited.items.some((other) => isSameTitle(other, item));
    setCssVariables(row.card, { "--rc": color });
    row.title.textContent = title;
    setTextOrRemove(row.details, details);
    if (isPresent) {
      row.present.textContent = "✓ dans la setlist";
      row.add.remove();
    } else row.present.remove();
    row.add.addEventListener("click", () => {
      if (item) addItem(item);
      else addTune(tune);
      draw();
    });
    return content;
  }

  function addItem(item) {
    edited.items.push({ ...item, uid: createRandomId("x") });
    saveData();
  }
  function addTune(tune) {
    addItem(toTuneItem(addBandTune(band, tune)));
  }
}

/** Les morceaux se voient seuls : ils se cherchent partout. */
function readShownKinds(band) {
  const kept = (view.pk || [SETS, SONGS]).filter((kind) => kind !== TUNES);
  if (view.pk && !kept.length) return [TUNES];
  return kept.some((kind) => LISTS[kind](band).length) ? kept : [TUNES];
}

/** Sets et chansons s'ajoutent l'un à l'autre ; il reste toujours une nature. */
function toggleKind(shownKinds, kind) {
  if (kind === TUNES || shownKinds.includes(TUNES)) return [kind];
  if (!shownKinds.includes(kind)) return [...shownKinds, kind];
  return shownKinds.length > 1 ? shownKinds.filter((other) => other !== kind) : shownKinds;
}

const isSameTitle = (a, b) =>
  a.k === b.k && ["z", "tid", "sid"].every((name) => a[name] === b[name]);

function listSets(band) {
  return band.zs.map((set) => {
    const title = getSetName(band, set);
    const titles = listSetTitles(band, set);
    const rhythm = getSetRhythm(band, set);
    return {
      title,
      rhythm,
      details: titles === title ? "" : titles,
      color: rhythmColor(rhythm),
      kind: SETS,
      isInReserve: isInReserve(set),
      item: { k: SETS, z: set.id, n: title },
    };
  });
}

const toTuneItem = ({ id, title }) => ({ k: TUNES, tid: id, n: title });

/** Sans `item` : un morceau d'une collection, à mettre d'abord dans le répertoire. */
const describeTuneChoice = (band, tune) => ({
  tune,
  kind: TUNES,
  title: tune.title,
  details: describeTune(tune),
  color: rhythmColor(tune.rhythm),
  item: band.rt.includes(tune) ? toTuneItem(tune) : null,
});

function listSongs(band) {
  return band.songs.map((song) => {
    const { id, title, sub = "", ty, r } = song;
    const item = { k: SONGS, sid: id, title, sub };
    if (ty) Object.assign(item, { ty, r });
    return {
      kind: SONGS,
      isInReserve: isInReserve(song),
      title,
      rhythm: r || SONGS,
      details: sub,
      color: getItemColor(item),
      item,
    };
  });
}
