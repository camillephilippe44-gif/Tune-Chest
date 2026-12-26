/** Onglet « Chansons » : les siennes et celles de ses groupes ; dans « À apprendre », les marquées. */
import {
  canUseBandSpace,
  getActiveTab,
  getSongs,
  normalizeTitle,
  refreshNavigation,
  saveData,
  showScreen,
} from "../../bridges/common.js";
import { listBandsWithSongs } from "../../bridges/songs.js";
import { createSong } from "./library.js";
import { createSongCard } from "./song-card.js";
import { openSongInfo } from "./song-info.js";
import { render } from "./templates.js";

const LEARNING_TAB = "learnsongs";
const NOTHING_TO_LEARN =
  "Aucune chanson à apprendre pour l’instant. Dans Chansons, touche ⋯ sur une chanson, puis" +
  " « À apprendre ».";

let searchText = "";

/** L'écran affiché est-il une liste de chansons, à redessiner après un changement ? */
export const isSongsTab = () => ["songs", LEARNING_TAB].includes(getActiveTab());
const isLearningTab = () => getActiveTab() === LEARNING_TAB;

export function showSongs() {
  const { content, refs } = render(isLearningTab() ? "songs-to-learn" : "songs");
  refs.search.value = searchText;
  refs.search.addEventListener("input", () => {
    searchText = refs.search.value;
    drawList(refs.list);
  });
  refs.create?.addEventListener("click", () => {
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
  const isLearning = isLearningTab();
  const songs = getSongs().filter(({ learn }) => learn || !isLearning);
  const found = sortByTitle(songs.filter(matchesSearch));
  list.replaceChildren(
    ...found.map(createCard),
    ...(found.length ? [] : [createEmptyMessage(songs.length > 0)]),
    ...(canUseBandSpace() && !isLearning ? listBandsWithSongs().map(createBandSongs) : []),
  );
}

const createCard = (song) => createSongCard(song, redrawSongs, { showsLearned: isLearningTab() });

function redrawSongs() {
  showSongs();
  refreshNavigation();
}

function createEmptyMessage(hasSongs) {
  const { content, refs } = render("no-song");
  const noSong = isLearningTab()
    ? NOTHING_TO_LEARN
    : "Aucune chanson pour l’instant : crée la première avec ＋ Nouvelle.";
  refs.message.textContent = hasSongs ? "Aucune chanson ne correspond." : noSong;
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
