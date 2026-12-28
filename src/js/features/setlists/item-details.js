/** Réglages d'un élément : nom affiché, présentateur, pense-bête, répertoires de la chanson. */
import { findTune, openSong, saveData } from "../../bridges/common.js";
import { createSongButtons, getItemSet, getItemSong } from "../../bridges/setlists.js";
import { BAND_SET, NOTE, SET, SONG, TUNE } from "./items.js";
import { render } from "./templates.js";
import { listRepertoires } from "../../shared/repertoires.js";

/** Ils gardent leur nom d'origine, et peuvent en avoir un autre dans la setlist. */
const NAMED_KINDS = [SET, TUNE, BAND_SET];

export function createItemDetails(item, refresh) {
  const { content, refs } = render("details");
  bindField(refs.presenter, item, "who");
  bindField(refs.reminder, item, "txt");
  mountChaining(refs.chained, item, refresh);
  if (item.k === NOTE) refs.instruments.closest("label").remove();
  else {
    bindField(refs.instruments, item, "ins");
    refs.instruments.addEventListener("change", refresh);
  }
  if (NAMED_KINDS.includes(item.k)) refs.specific.append(createNaming(item));
  else refs.specific.append(...createTitleFields(item, refresh));
  return content;
}

/** Enchaîné : pas de pause pour parler. */
function mountChaining(checkbox, item, refresh) {
  checkbox.checked = Boolean(item.en);
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) item.en = 1;
    else delete item.en;
    saveData();
    refresh();
  });
}

/** Enregistre un champ à chaque lettre ; `song` reçoit la même valeur s'il est donné. */
function bindField(input, item, name, song) {
  input.value = item[name] || "";
  input.addEventListener("input", () => {
    item[name] = input.value;
    if (song) song[name] = input.value;
    saveData();
  });
}

/** Suite ou morceau : un autre nom dans cette setlist, sans changer l'original. */
function createNaming(item) {
  const { content, refs } = render("naming");
  const set = item.k === SET && getItemSet(item);
  const original = set ? set.name : item.k === TUNE && findTune(item.tid)?.title;
  refs.name.placeholder = original || item.n || "";
  if (set) refs.subtitle.placeholder = listTitles(set);
  bindField(refs.name, item, "nm");
  bindField(refs.subtitle, item, "nsub");
  return content;
}

const listTitles = (set) =>
  set.ids
    .map((id) => findTune(id)?.title)
    .filter(Boolean)
    .join(" · ");

/** Chanson, morceau sans partition ou note. */
function createTitleFields(item, refresh) {
  const song = item.k === SONG ? getItemSong(item) : null;
  const title = render("title");
  title.refs.title.placeholder = item.k === NOTE ? "Texte (ex. Pause)" : "Titre de la chanson";
  bindField(title.refs.title, item, "title", song);
  const parts = [title.content];

  if (item.k === SONG && item.ty !== "m") {
    const artist = render("artist");
    bindField(artist.refs.artist, item, "sub", song);
    parts.push(artist.content);
  }
  if (song) {
    if (listRepertoires().length) parts.push(createContexts(song));
    parts.push(createSongActions(song, refresh));
  }
  return parts;
}

function createContexts(song) {
  const { content, refs } = render("contexts");
  for (const name of listRepertoires()) {
    const context = render("context");
    context.refs.name.textContent = name;
    context.refs.checked.checked = (song.ctx || []).includes(name);
    context.refs.checked.addEventListener("change", ({ target }) => {
      const others = (song.ctx || []).filter((other) => other !== name);
      song.ctx = target.checked ? [...others, name] : others;
      saveData();
    });
    refs.contexts.append(context.content);
  }
  return content;
}

function createSongActions(song, refresh) {
  const { content, refs } = render("song-actions");
  refs.show.addEventListener("click", () =>
    openSong(song, { isFullScreen: true, onChange: refresh }),
  );
  refs.actions.append(createSongButtons(song, refresh));
  return content;
}
