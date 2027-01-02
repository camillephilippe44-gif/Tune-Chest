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
import { addBandChoice, getChosenBand } from "../../bridges/band-choice.js";
import { createCeilidhLauncher } from "../../bridges/ceilidh.js";
import { createLiveDefaults } from "../../bridges/live-view.js";
import { createSongCard, editLyrics, openLive, startLive } from "../../bridges/setlists.js";
import { addOptions, selectValue } from "../../shared/dom.js";
import { render } from "./templates.js";

/** Setlist choisie : son identifiant, ou son nom. */
let selectedKey = null;
const getKey = ({ id, name }) => id ?? name;

export function showLiveScreen() {
  const { content, refs } = render("live");
  addBandChoice(content, showLiveScreen);
  refs.ceilidh.replaceWith(createCeilidhLauncher());
  refs.defaults.replaceWith(createLiveDefaults());
  mountLauncher(refs);
  mountSongs(refs);
  showScreen(content);
}

function mountLauncher({ launcher, setlist, start, prepare, noSetlist }) {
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
  selectValue(setlist, Math.max(0, setlists.map(getKey).indexOf(selectedKey)));
  setlist.addEventListener("change", () => {
    selectedKey = getKey(setlists[Number(setlist.value)]);
  });
  const getSelected = () => setlists[Number(setlist.value)];
  start.addEventListener("click", () => startLive(getSelected()));
  prepare.addEventListener("click", () => openLive(getSelected()));
}

/** Dans Band, celles du groupe choisi ; sinon toutes, celles des groupes d'abord. */
function listSetlists() {
  const band = getChosenBand();
  if (band) return band.sls || [];
  return [...getBands().flatMap(({ sls: setlists = [] }) => setlists), ...getSetlists()];
}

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
