/** ＋ → « Chanson » : le titre suffit ; la chanson est créée, puis on choisit ses paroles. */
import {
  getSongs,
  normalizeTitle,
  openTab,
  saveData,
  showScreen,
  toast,
} from "../../../bridges/common.js";
import { addSong } from "../library.js";
import { showSongs } from "../screen.js";
import { render } from "../templates.js";
import { LYRICS } from "../view-settings.js";
import { openSongView } from "../view/song-view.js";
import { openLyricsFinder } from "./lyrics-finder.js";

const FOCUS_DELAY = 50;

export function showNewSong() {
  const { content, refs } = render("new-song");
  refs.form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = refs.title.value.trim();
    if (title) create(title);
    else refs.title.focus();
  });
  showScreen(content);
  setTimeout(() => refs.title.focus(), FOCUS_DELAY);
}

function create(title) {
  const name = normalizeTitle(title);
  const isKnown = getSongs().some((song) => normalizeTitle(song.title) === name);
  const song = addSong(title);
  saveData();
  openTab("songs");
  toast(isKnown ? "Déjà dans tes chansons" : "✓ Chanson créée", song.title);
  const read = () => openSongView(song, { part: LYRICS, onChange: showSongs });
  if (song.ltx) read();
  else openLyricsFinder(song, { onChosen: read, onChange: showSongs });
}
