/** Chansons du groupe : en créer une, ou en prendre dans les siennes. */
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import { createRandomId } from "../../shared/ids.js";
import { getSongs, notify, saveData, scrollToTop } from "../../bridges/common.js";
import { createSongCard } from "../../bridges/setlists.js";
import { copyData } from "../../shared/lists.js";
import { hasSeveralInstruments } from "../../shared/instruments/instruments.js";
import { listWrittenInstruments } from "./repertoire/tune-instruments.js";
import { updateView } from "./store.js";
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
    openSong(song);
    const name = document.querySelector(".band-set-name input");
    name?.focus();
    name?.select();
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
  const hasInstruments = hasSeveralInstruments(listWrittenInstruments(band));
  const cards = songs.map((song) =>
    createSongCard(song, refresh, { onEdit: () => openSong(song), hasInstruments }),
  );
  refs.songs.replaceWith(...(cards.length ? cards : [createMessage(NO_SONG)]));
  return content;

  /** Même page que pour un set : `view.s` dit lequel, ou laquelle, est ouvert. */
  function openSong({ id }) {
    updateView({ s: id });
    refresh();
    scrollToTop();
  }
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
