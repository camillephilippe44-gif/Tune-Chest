/** Chansons du groupe : en créer une, ou en prendre dans les siennes. */
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import { createRandomId } from "../../shared/ids.js";
import { getSongs, notify, saveData } from "../../bridges/common.js";
import { editNewSong } from "../../bridges/band.js";
import { createSongCard } from "../../bridges/setlists.js";
import { copyData } from "../../shared/lists.js";
import { createMessage, render } from "./templates.js";

const NO_SONG =
  "Aucune chanson dans le groupe. Crée-en une ou ajoute une de tes chansons : " +
  "tous les membres pourront la lire et la modifier.";

export function createSongs(band, refresh) {
  const { content, refs } = render("songs");
  refs.create.addEventListener("click", () => {
    const song = { id: createRandomId("g"), title: "Nouvelle chanson", sub: "", ctx: [] };
    band.songs.push(song);
    saveData();
    editNewSong(song);
  });
  refs.copy.addEventListener("click", () => {
    if (!getSongs().length) {
      notify("Tu n’as pas encore de chanson dans 🎵 Chansons.");
      return;
    }
    openSongChoice((song) => {
      band.songs.push({
        ...copyData(song),
        id: createRandomId("g"),
        ctx: [],
        learn: undefined,
      });
      saveData();
      refresh();
    });
  });
  const songs = [...band.songs].sort((a, b) => a.title.localeCompare(b.title));
  const cards = songs.map((song) => createSongCard(song, refresh));
  refs.songs.replaceWith(...(cards.length ? cards : [createMessage(NO_SONG)]));
  return content;
}

function openSongChoice(onChoose) {
  const { refs } = render("song-choice");
  const close = openDialog(refs.dialog);
  refs.cancel.addEventListener("click", close);
  refs.songs.replaceWith(...getSongs().map(createChoice));

  function createChoice(song) {
    const { content, refs: row } = render("song-to-copy");
    row.title.textContent = `🎵 ${song.title}`;
    setTextOrRemove(row.artist, song.sub && `· ${song.sub}`);
    row.choose.addEventListener("click", () => {
      close();
      onChoose(song);
    });
    return content;
  }
}
