/** Chansons publiques d'un musicien. */
import {
  getSongs,
  importSong,
  normalizeTitle,
  openSong,
  saveData,
  toast,
} from "../../../shared/legacy.js";
import { prepareVisitedSong } from "../../../shared/legacy-musicians.js";
import { createNote, render } from "../templates.js";

export function showSongs(container, { catalogue }) {
  const songs = [...(catalogue.songs || [])].sort((a, b) =>
    normalizeTitle(a.title).localeCompare(normalizeTitle(b.title)),
  );
  if (songs.length) container.append(...songs.map(createSong));
  else container.append(createNote("Ce musicien n’a pas encore de chanson publique."));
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
