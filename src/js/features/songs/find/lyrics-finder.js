/** Fenêtre « Choisir les paroles » : versions trouvées sur internet, à lire avant d'en garder une. */
import { openDialog, setCssVariables } from "../../../shared/dom.js";
import { confirmAction, saveData } from "../../../bridges/common.js";
import { getShownLyrics } from "../lyrics-versions.js";
import { openLyricsEditor } from "../editor/lyrics-editor.js";
import { fitLines } from "../fit-lines.js";
import { updateInSetlists } from "../library.js";
import { render } from "../templates.js";
import { getWebSearchAddress, searchLyrics } from "./lyrics-search.js";

const NOTHING_FOUND =
  "Aucune parole trouvée. Vérifie l’orthographe du titre, ajoute le nom d’un artiste, ou cherche" +
  " sur internet.";
const MOST_ARTISTS = 3;
const TEXT_SIZES = { smallest: 11, largest: 16 };

/** `onChosen` : des paroles ont été gardées ; `onChange` : écran à redessiner. */
export function openLyricsFinder(song, { onChosen = () => {}, onChange = () => {} } = {}) {
  const { refs } = render("lyrics-finder");
  const close = openDialog(refs.dialog, onChange);
  let lastSearch = 0;

  refs.title.textContent = song.title;
  refs.search.value = song.title;
  refs.close.addEventListener("click", close);
  refs.form.addEventListener("submit", (event) => {
    event.preventDefault();
    refs.search.blur();
    search();
  });
  refs.write.addEventListener("click", () => {
    close();
    openLyricsEditor(song, onChange);
  });
  search();

  async function search() {
    const title = refs.search.value.trim();
    if (!title) return;
    lastSearch += 1;
    const thisSearch = lastSearch;
    refs.web.href = getWebSearchAddress(title);
    refs.versions.replaceChildren();
    refs.status.textContent = "Recherche…";
    const { versions = [], problem } = await searchLyrics(title);
    if (thisSearch !== lastSearch) return;
    refs.status.textContent = problem || describeCount(versions.length);
    refs.versions.replaceChildren(...versions.map((version) => createVersion(version, choose)));
    for (const text of refs.versions.querySelectorAll(".lyrics-version-text")) keepLines(text);
  }

  async function choose({ artists, text }) {
    const lyrics = getShownLyrics(song);
    if (lyrics.ltx && !(await confirmAction("Remplacer les paroles actuelles ?"))) return;
    lyrics.ltx = text;
    lyrics.lweb = 1;
    delete lyrics.lfm;
    if (!song.sub && artists.length) {
      [song.sub] = artists;
      updateInSetlists(song, "sub");
    }
    saveData();
    close();
    onChosen();
  }
}

/** Les vers se lisent comme ils ont été écrits, sans passage à la ligne de plus. */
function keepLines(text) {
  const setSize = (size) => setCssVariables(text, { "--version-size": `${size}px` });
  fitLines(text.parentElement, [text], { ...TEXT_SIZES, setSize });
}

function describeCount(count) {
  if (!count) return NOTHING_FOUND;
  return count > 1 ? `${count} versions trouvées. Touche pour lire.` : "1 version trouvée.";
}

function createVersion(version, onChoose) {
  const { card, summary, artists, title, text, choose } = render("lyrics-version").refs;
  const others = version.artists.length - MOST_ARTISTS;
  const names = version.artists.slice(0, MOST_ARTISTS).join(", ");
  artists.textContent = others > 0 ? `${names} +${others}` : names;
  title.textContent = version.title;
  text.textContent = version.text;
  summary.addEventListener("click", () => {
    const isOpen = card.classList.toggle("is-open");
    summary.setAttribute("aria-expanded", isOpen);
  });
  choose.addEventListener("click", () => onChoose(version));
  return card;
}
