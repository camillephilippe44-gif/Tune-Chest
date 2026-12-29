/** Paroles d'une chanson : le texte que j'ai choisi, transposé comme je la joue. */
import { getSongParts, getSongSettings } from "../../bridges/practice.js";
import { getTextSize } from "./settings.js";
import { render } from "./templates.js";

export function createLyrics({ song }, { redraw }) {
  const { content, refs } = render("practice-lyrics");
  const settings = getSongSettings();
  const name = settings.getLyricsName(song);
  if (name) refs.version.textContent = `📝 ${name} ▾`;
  else refs.version.remove();
  refs.version.addEventListener("click", () => settings.openLyricsChoice(song, redraw));
  refs.lyrics.append(getSongParts().createLyrics(song));
  return content;
}

/** Transposition, pour les paroles comme pour la grille ; le capo se choisit sur la chanson. */
export const createSongControls = ({ song }, { redraw }) =>
  getSongParts().createControls(song, redraw, { isCapoHidden: true }) || "";

export function fitLyrics(page) {
  for (const holder of page.querySelectorAll(".practice-lyrics")) {
    getSongParts().fitLyrics(holder, getTextSize());
  }
}
