/** Chansons publiques d'un musicien. */
import {
  getSongs,
  importSong,
  normalizeTitle,
  openSong,
  saveData,
  toast,
} from "../../../bridges/common.js";
import { prepareVisitedSong } from "../../../bridges/musicians.js";
import { render } from "../templates.js";
import { createSearchField, matchesSearch } from "./search-field.js";
import { createEmptyList, matchesShared } from "./shared-buttons.js";

export function showSongs(container, { catalogue, isKnown, showAll }) {
  const songs = [...catalogue.songs].sort((a, b) =>
    normalizeTitle(a.title).localeCompare(normalizeTitle(b.title)),
  );
  const list = document.createElement("div");
  const drawList = () => {
    const shown = songs.filter(
      (song) => matchesShared(song, isKnown) && matchesSearch([song.title, song.sub]),
    );
    if (shown.length) list.replaceChildren(...shown.map(createSong));
    else list.replaceChildren(createEmptyList("Aucune chanson ne correspond.", showAll));
  };
  container.append(createSearchField("Rechercher un titre…", drawList), list);
  drawList();
}

function createSong(song) {
  const { card, ...refs } = render("musician-song").refs;
  const { sub: artist, key, capo } = song;
  const details = [artist, key && `🎼 ${key}`, capo && `capo ${capo}`];
  refs.title.textContent = song.title;
  refs.details.textContent = details.filter(Boolean).join(" · ");
  refs.show.addEventListener("click", () => openSong(prepareVisitedSong(song)));
  const isMine = getSongs().some(
    ({ title }) => normalizeTitle(title) === normalizeTitle(song.title),
  );
  (isMine ? refs.add : refs.owned).remove();
  refs.add.addEventListener("click", () => {
    const isNew = importSong(song);
    saveData();
    toast(isNew ? "📥 Ajoutée à tes chansons" : "Déjà chez toi", song.title);
    card.replaceWith(createSong(song));
  });
  return card;
}
