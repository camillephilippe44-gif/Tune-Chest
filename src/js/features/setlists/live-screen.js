/** Onglet Live : choisir la setlist à jouer, retrouver les paroles des chansons. */
import {
  addSong,
  askText,
  getBands,
  getSetlists,
  getSongs,
  normalizeTitle,
  saveData,
  showScreen,
} from "../../bridges/common.js";
import { createLiveDefaults } from "../../bridges/live-view.js";
import { createSongCard, editLyrics, openLive, rewindLive } from "../../bridges/setlists.js";
import { addOptions, selectValue } from "../../shared/dom.js";
import { render } from "./templates.js";

let selectedIndex = 0;

export function showLiveScreen() {
  const { content, refs } = render("live");
  refs.defaults.replaceWith(createLiveDefaults());
  mountLauncher(refs);
  mountSongs(refs);
  showScreen(content);
}

function mountLauncher({ launcher, setlist, start, noSetlist }) {
  const setlists = listSetlists();
  if (!setlists.length) {
    launcher.remove();
    return;
  }
  noSetlist.remove();
  addOptions(
    setlist,
    setlists.map(({ name }, index) => ({ value: index, label: name })),
  );
  selectValue(setlist, Math.min(selectedIndex, setlists.length - 1));
  setlist.addEventListener("change", () => {
    selectedIndex = Number(setlist.value);
  });
  start.addEventListener("click", () => {
    rewindLive();
    openLive(setlists[Number(setlist.value)]);
  });
}

/** Celles des groupes d'abord. */
const listSetlists = () => [
  ...getBands().flatMap(({ sls: setlists = [] }) => setlists),
  ...getSetlists(),
];

function mountSongs({ filter, newSong, songs, noSong }) {
  const draw = () => {
    const words = normalizeTitle(filter.value);
    const found = getSongs()
      .filter((song) => normalizeTitle(song.title).includes(words))
      .sort((a, b) => a.title.localeCompare(b.title));
    songs.replaceChildren(...found.map((song) => createSongCard(song, showLiveScreen)));
    noSong.hidden = found.length > 0;
  };
  filter.addEventListener("input", draw);
  newSong.addEventListener("click", async () => {
    const title = ((await askText("Titre de la chanson")) || "").trim();
    if (!title) return;
    const song = addSong({ title });
    saveData();
    editLyrics(song, showLiveScreen);
  });
  draw();
}
