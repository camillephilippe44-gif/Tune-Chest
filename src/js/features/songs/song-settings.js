/** Ce que la page d'une chanson du groupe (features/band/song-page/) demande aux chansons. */
import { openLyricsEditor } from "./editor/lyrics-editor.js";
import { updateInSetlists } from "./library.js";
import { hasLyrics, hasVersions } from "./lyrics-versions.js";
import { chooseOwnCapo } from "./own-capo.js";
import { getSongColor } from "./setlist-items.js";
import { hasGrid, keepShownGrid } from "./song-grid.js";
import { openSongMenu } from "./song-card.js";
import { fillLinks } from "./song-links.js";
import { getPlayedSong } from "./transposition.js";
import { getShownName, openVersionsMenu } from "./versions-menu.js";

export const songSettings = {
  getColor: getSongColor,
  getPlayedSong,
  hasGrid,
  keepShownGrid,
  hasLyrics,
  chooseOwnCapo,
  fillLinks,
  updateInSetlists,
  /** Nom des paroles que je vois, ou un texte vide si la chanson n'en a qu'unes. */
  getLyricsName: (song) => (hasVersions(song) ? getShownName(song) : ""),
  openLyricsChoice: (song, onChange) =>
    openVersionsMenu(song, { onChange, onWrite: () => openLyricsEditor(song, onChange) }),
  openMenu: (song, onChange) => openSongMenu(song, onChange, { onInfo: null }),
};
