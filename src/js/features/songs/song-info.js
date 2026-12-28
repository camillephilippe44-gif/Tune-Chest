/** Fenêtre « Infos de la chanson » : titre, artiste, tonalité, capo, tempo, liens, notes. */
import { openDialog } from "../../shared/dom.js";
import { createDurationField } from "../../shared/duration/duration-field.js";
import { getActiveTab, saveData } from "../../bridges/common.js";
import { listBandMusicians, redrawSongScreens } from "../../bridges/songs.js";
import { canUseCapo } from "./capo-use.js";
import { openLyricsEditor } from "./editor/lyrics-editor.js";
import { findBand, updateInSetlists } from "./library.js";
import { isSongsTab, showSongs } from "./screen.js";
import { fillLinks } from "./song-links.js";
import { render } from "./templates.js";
import { chooseOwnCapo } from "./own-capo.js";
import { enableCapo, getChosenCapo, setOwnCapoFret } from "./view-settings.js";

const FOCUS_DELAY = 50;
const NUMBERS = ["capo", "bpm"];
const FIELDS_IN_SETLISTS = ["title", "sub"];

export function openSongInfo(song, { isNew = false } = {}) {
  if (!song) return;
  const { refs } = render("song-info");
  const close = openDialog(refs.dialog, redrawScreen);
  refs.heading.textContent = isNew ? "✏️ Nouvelle chanson" : "✏️ Infos de la chanson";
  for (const input of refs.dialog.querySelectorAll("[data-field]")) bindField(input, song);
  if (findBand(song)) bindOwnCapo(refs.capoFret, song);
  refs.ownCapo.hidden = !findBand(song);
  mountSinger(refs, song);
  if (!canUseCapo(song)) refs.capo.remove();
  mountDuration(refs, song);
  fillLinks(refs.links, song);
  refs.done.addEventListener("click", close);
  refs.lyrics.addEventListener("click", () => openLyricsEditor(song, close));
  if (isNew) {
    setTimeout(() => {
      refs.title.focus();
      refs.title.select();
    }, FOCUS_DELAY);
  }
}

/** Dans un groupe, chacun a son capo : les autres ne voient pas le changement. */
function bindOwnCapo(input, song) {
  input.value = getChosenCapo(song) || "";
  input.addEventListener("input", () => chooseOwnCapo(song, readField("capo", input.value) || 0));
}

function mountDuration(refs, song) {
  const onInput = (seconds) => {
    if (seconds) song.du = seconds;
    else delete song.du;
    saveData();
  };
  refs.duration.replaceWith(createDurationField(song.du, { onInput }));
}

/** Dans un groupe seulement : les prénoms des musiciens sont proposés. */
function mountSinger(refs, song) {
  const band = findBand(song);
  if (band) refs.singers.append(...listBandSingers(band).map((name) => new Option(name, name)));
  else refs.singer.remove();
}

/** Musiciens du groupe, et ceux déjà notés sur ses chansons. */
function listBandSingers(band) {
  const noted = band.songs.map(({ lead }) => lead?.trim()).filter(Boolean);
  return [...new Set([...listBandMusicians(band), ...noted])];
}

function redrawScreen() {
  if (isSongsTab()) showSongs();
  else redrawSongScreens(getActiveTab());
}

function bindField(input, song) {
  const { field } = input.dataset;
  if (field === "capo" && findBand(song)) return;
  input.value = song[field] ?? "";
  input.addEventListener("input", () => {
    const value = readField(field, input.value);
    if (field === "title" && !value) return;
    if (value) song[field] = value;
    else delete song[field];
    if (field === "capo") {
      setOwnCapoFret(song, 0);
      enableCapo(song, Boolean(value));
    }
    if (FIELDS_IN_SETLISTS.includes(field)) updateInSetlists(song, field);
    saveData();
  });
}

function readField(field, text) {
  if (field === "title") return text.trim();
  if (!NUMBERS.includes(field)) return text;
  const number = parseInt(text, 10);
  return number > 0 ? number : "";
}
