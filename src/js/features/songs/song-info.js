/** Fenêtre « Infos de la chanson » : titre, artiste, tonalité, capo, tempo, liens, notes. */
import { openDialog } from "../../shared/dom.js";
import { getActiveTab, saveData } from "../../bridges/common.js";
import { redrawSongScreens } from "../../bridges/songs.js";
import { openLyricsEditor } from "./editor/lyrics-editor.js";
import { updateInSetlists } from "./library.js";
import { showSongs } from "./screen.js";
import { fillLinks } from "./song-links.js";
import { render } from "./templates.js";
import { setOwnCapoFret } from "./view-settings.js";

const FOCUS_DELAY = 50;
const NUMBERS = ["capo", "bpm"];
const FIELDS_IN_SETLISTS = ["title", "sub"];

export function openSongInfo(song, { isNew = false } = {}) {
  if (!song) return;
  const { refs } = render("song-info");
  const close = openDialog(refs.dialog, redrawScreen);
  refs.heading.textContent = isNew ? "✏️ Nouvelle chanson" : "✏️ Infos de la chanson";
  for (const input of refs.dialog.querySelectorAll("[data-field]")) bindField(input, song);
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

function redrawScreen() {
  if (getActiveTab() === "songs") showSongs();
  else redrawSongScreens(getActiveTab());
}

function bindField(input, song) {
  const { field } = input.dataset;
  input.value = song[field] ?? "";
  input.addEventListener("input", () => {
    const value = readField(field, input.value);
    if (field === "title" && !value) return;
    if (value) song[field] = value;
    else delete song[field];
    if (field === "capo") setOwnCapoFret(song, 0);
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
