/** Onglet « Chansons » : recherche, chansons de la personne et de ses groupes. */
import {
  canUseBandSpace,
  getSongs,
  normalizeTitle,
  saveData,
  showScreen,
} from "../../shared/legacy.js";
import { listBandsWithSongs } from "../../shared/legacy-songs.js";
import { createSong } from "./library.js";
import { createSongCard } from "./song-card.js";
import { openSongInfo } from "./song-info.js";
import { render } from "./templates.js";

let searchText = "";

export function showSongs() {
  const { content, refs } = render("songs");
  refs.search.value = searchText;
  refs.search.addEventListener("input", () => {
    searchText = refs.search.value;
    drawList(refs.list);
  });
  refs.create.addEventListener("click", () => {
    const song = createSong("Nouvelle chanson");
    getSongs().push(song);
    saveData();
    openSongInfo(song, { isNew: true });
  });
  drawList(refs.list);
  showScreen(content);
}

const sortByTitle = (songs) => [...songs].sort((a, b) => a.title.localeCompare(b.title));

function matchesSearch({ title, sub, auth }) {
  const words = normalizeTitle(searchText);
  return !words || normalizeTitle(`${title} ${sub || ""} ${auth || ""}`).includes(words);
}

function drawList(list) {
  const songs = getSongs();
  const found = sortByTitle(songs.filter(matchesSearch));
  list.replaceChildren(
    ...found.map(createCard),
    ...(found.length ? [] : [createEmptyMessage(songs.length > 0)]),
    ...(canUseBandSpace() ? listBandsWithSongs().map(createBandSongs) : []),
  );
}

const createCard = (song) => createSongCard(song, showSongs);

function createEmptyMessage(hasSongs) {
  const { content, refs } = render("no-song");
  refs.message.textContent = hasSongs
    ? "Aucune chanson ne correspond."
    : "Aucune chanson pour l’instant : crée la première avec ＋ Nouvelle.";
  return content;
}

function createBandSongs({ name, songs = [] }) {
  const found = sortByTitle(songs.filter(matchesSearch));
  if (!found.length) return "";
  const { content, refs } = render("band-heading");
  refs.name.textContent = name || "";
  content.append(...found.map(createCard));
  return content;
}
