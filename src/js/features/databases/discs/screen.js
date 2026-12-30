/** Écran Discographie : chercher un groupe ou un disque, puis ouvrir le disque. */
import { scrollToTop, showScreen, stopPlayback } from "../../../bridges/common.js";
import { createSessionCredit } from "../../../shared/session-credit/session-credit.js";
import { normalizeTitle } from "../../../bridges/common.js";
import { createMessage, plural } from "../messages.js";
import { render } from "../templates.js";
import { loadSessionTunes } from "../tunes.js";
import { loadAlbums } from "./albums.js";
import { createCover, loadCovers } from "./covers.js";
import { createDiscPage } from "./disc-page.js";
import { goBack, view } from "./state.js";

const COVER_SIZE = 48;
const MAX_DISCS = 60;
const MIN_LETTERS = 2;
const RETURN_LABELS = {
  sets: "‹ Retour à la suite en cours",
  add: "‹ Retour à la recherche de morceaux",
  disco: "‹ Retour au disque précédent",
};
const RETURN_TO_TUNE = "‹ Retour au morceau";
const NO_DISCS =
  "Les disques ne sont pas encore chargés. Dans ＋ Ajouter, touche « Télécharger The " +
  "Session » : les disques viennent avec les morceaux.";

export async function showDiscScreen() {
  const { content, refs } = render("disc-screen");
  fillReturnButton(refs.return);
  refs.credit.replaceWith(createSessionCredit());
  refs.search.value = view.text;
  refs.results.append("Chargement…");
  showScreen(content);

  const [{ albums, hasOrder }, sessionTunes] = await Promise.all([
    readAlbums(),
    loadSessionTunes(),
  ]);
  if (!refs.results.isConnected) return;
  if (!albums.size) {
    refs.results.replaceChildren(createMessage(NO_DISCS));
    return;
  }
  const draw = () => {
    const album = albums.get(view.discKey);
    if (!album) {
      view.discKey = null;
      refs.results.replaceChildren(...createList([...albums.values()], open));
    } else {
      const page = createDiscPage(album, { hasOrder, sessionTunes, onClose: () => open(null) });
      refs.results.replaceChildren(page.content);
      page.afterShown();
    }
    loadCovers(refs.results);
  };
  function open(discKey) {
    view.discKey = discKey;
    stopPlayback();
    draw();
    if (discKey) scrollToTop();
  }
  refs.search.addEventListener("input", () => {
    Object.assign(view, { text: refs.search.value, discKey: null, artist: null });
    draw();
  });
  draw();
}

async function readAlbums() {
  try {
    return await loadAlbums();
  } catch (error) {
    console.warn("Disques illisibles", error);
    return { albums: new Map(), hasOrder: true };
  }
}

function fillReturnButton(button) {
  const { origin } = view;
  if (!origin) {
    button.parentElement.remove();
    return;
  }
  button.textContent = RETURN_LABELS[origin] || RETURN_TO_TUNE;
  button.addEventListener("click", goBack);
}

function createList(albums, open) {
  const text = normalizeTitle(view.text);
  if (text.length < MIN_LETTERS) return ["Tape au moins 2 lettres."];
  const isWanted = ({ artist, title }) =>
    view.artist
      ? artist === view.artist
      : [artist, title].some((name) => normalizeTitle(name).includes(text));
  const found = albums
    .filter(isWanted)
    .sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
  if (!found.length) return ["Aucun résultat."];

  const shown = found.slice(0, MAX_DISCS);
  const elements = shown.flatMap((album, index) => {
    const isSameArtist = album.artist === shown[index - 1]?.artist;
    return [...(isSameArtist ? [] : [createArtistHeading(album)]), createButton(album, open)];
  });
  const hidden = found.length - shown.length;
  if (hidden) elements.push(createMessage(`… ${hidden} autres : précise la recherche.`));
  return elements;
}

function createArtistHeading({ artist }) {
  const { heading } = render("disc-artist").refs;
  heading.textContent = artist || "?";
  return heading;
}

function createButton(album, open) {
  const { key, title, tracks } = album;
  const { button, name, detail } = render("disc").refs;
  button.prepend(createCover(album, COVER_SIZE));
  name.textContent = title || "?";
  detail.textContent = `${tracks.length} ${plural("morceau", tracks.length)}`;
  button.addEventListener("click", () => open(key));
  return button;
}
