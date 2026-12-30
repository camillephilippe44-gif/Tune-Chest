/** Chansons du groupe : en créer une, ou en prendre dans les siennes. */
import { getFirstName } from "./first-names.js";
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import { createRandomId } from "../../shared/ids.js";
import { getSongs, notify, saveData } from "../../bridges/common.js";
import { createSongCard } from "../../bridges/setlists.js";
import { copyData } from "../../shared/lists.js";
import { hasSeveralInstruments } from "../../shared/instruments/instruments.js";
import { BACKING, LEAD, readSingers } from "../../shared/singers.js";
import { getSongSettings } from "../../bridges/band.js";
import { listKeyLabels, NO_DURATION, NO_GRID, NO_LYRICS } from "./repertoire/title-filters.js";
import { isInReserve } from "./repertoire/reserve.js";
import { SONGS } from "./repertoire/title-order.js";
import { listWrittenInstruments } from "./repertoire/tune-instruments.js";
import { render } from "./templates.js";

const NO_SONG =
  "Aucune chanson dans le groupe. Crée-en une ou ajoute une de tes chansons : " +
  "tous les membres pourront la lire et la modifier.";

export const SONG_PART = {
  emptyMessage: NO_SONG,
  listActions: (band, page) => [
    { label: "📝 Nouvelle chanson", action: () => createSong(band, page) },
    { label: "📂 Depuis mes chansons", action: () => copyOwnSong(band, page) },
  ],
  listTitles(band, page) {
    const hasInstruments = hasSeveralInstruments(listWrittenInstruments(band));
    const onEdit = (song) => () => page.open(song.id);
    return band.songs.map((song) => ({
      ...describeTitle(song),
      createCard: () =>
        createSongCard(song, page.refresh, { onEdit: onEdit(song), hasInstruments })
          .firstElementChild,
    }));
  },
};

/** Ce que lisent les filtres (repertoire/title-filters.js). */
function describeTitle(song) {
  const { hasGrid, hasLyrics } = getSongSettings();
  const missing = [];
  if (!hasGrid(song)) missing.push(NO_GRID);
  if (!song.du) missing.push(NO_DURATION);
  if (!hasLyrics(song)) missing.push(NO_LYRICS);
  return {
    missing,
    kind: SONGS,
    isInReserve: isInReserve(song),
    title: song.title,
    text: `${song.title} ${song.sub || ""}`,
    rhythm: song.r || SONGS,
    rhythms: song.r ? [song.r] : [],
    keys: listKeyLabels(song.key),
    singers: [...readSingers(song[LEAD]), ...readSingers(song[BACKING])].map(getFirstName),
    duration: song.du,
  };
}

function createSong(band, page) {
  const song = { id: createRandomId("g"), title: "Nouvelle chanson", sub: "", ctx: [] };
  band.songs.push(song);
  saveData();
  page.open(song.id);
  const name = document.querySelector(".band-set-name input");
  name?.focus();
  name?.select();
}

function copyOwnSong(band, page) {
  if (!getSongs().length) {
    notify("Tu n’as pas encore de chanson dans 🎵 Chansons.");
    return;
  }
  openSongChoice((song) => {
    band.songs.push({ ...copyData(song), id: createRandomId("g"), ctx: [], learn: undefined });
    saveData();
    page.refresh();
  });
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
