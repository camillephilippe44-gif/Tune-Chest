/** Aperçu d'une chanson dans une setlist : ses boutons, ses paroles et sa grille. */
import { createChordControls } from "./chord-controls.js";
import { liveSettings } from "./live/live-settings.js";
import { hasLyrics } from "./lyrics-versions.js";
import { createLyrics } from "./lyrics-view.js";
import { findItemSong } from "./setlist-items.js";
import { createSongGrid, hasGrid } from "./song-grid.js";
import { render } from "./templates.js";
import { getShift } from "./transposition.js";
import { areChordsHidden } from "./view-settings.js";

const GRID_RATIO = 0.85;

/** Paroles et grille d'une chanson. */
export function createSongPreview(item, redraw) {
  const song = findItemSong(item);
  if (!song) return [createNoLyrics()];
  const isWithGrid = hasGrid(song);
  const content = [createChordControls(song, redraw) || ""];
  if (hasLyrics(song)) {
    const holder = document.createElement("div");
    holder.className = "live-lyrics";
    holder.classList.toggle("live-fixed-width", liveSettings.isFixedWidth);
    const options = { shift: getShift(song), areChordsHidden: areChordsHidden(song) };
    holder.append(createLyrics(song, options));
    content.push(holder);
  } else if (!isWithGrid) content.push(createNoLyrics());
  if (isWithGrid && !(areChordsHidden(song) && hasLyrics(song))) {
    const holder = document.createElement("div");
    holder.className = "live-grid";
    holder.append(createSongGrid(song, getGridSize()));
    content.push(holder);
  }
  return content;
}

const getGridSize = () => Math.round(liveSettings.textSize * GRID_RATIO);
const createNoLyrics = () =>
  createMessage(
    "Pas encore de paroles pour cette chanson. Ajoute-les dans l’onglet Live → Paroles et textes.",
  );

function createMessage(text) {
  const { content, refs } = render("live-message");
  refs.message.textContent = text;
  return content;
}
