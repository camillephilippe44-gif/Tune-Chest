/** Artistes et disques dont le nom correspond à la recherche. */
import { matchesQuery } from "../../../shared/legacy-tune.js";
import { normalizeTitle } from "../../../shared/legacy.js";
import { loadAlbums } from "../discs/albums.js";
import { createCover, loadCovers } from "../discs/covers.js";
import { openDiscs } from "../discs/state.js";
import { createMessage, plural } from "../messages.js";
import { render } from "../templates.js";

const ARTISTS_ONLY = "a";
const DISCS_ONLY = "d";
/** Quand on cherche partout, les morceaux gardent la place. */
const LIMITS = { mixed: 4, alone: 20 };
const MIN_LETTERS = { mixed: 3, alone: 2 };
const COVER_SIZE = 36;

export async function showDiscResults(container, query, kind) {
  const place = kind ? "alone" : "mixed";
  if (normalizeTitle(query).length < MIN_LETTERS[place]) {
    container.replaceChildren();
    return;
  }
  container.dataset.query = query;
  const albums = await readAlbums();
  if (container.dataset.query !== query || !container.isConnected) return;
  const artists = kind === DISCS_ONLY ? [] : findArtists(albums, query);
  const discs = kind === ARTISTS_ONLY ? [] : findDiscs(albums, query);
  const limit = LIMITS[place];
  container.replaceChildren(
    ...createSection("artists-heading", artists.map(createArtist), limit),
    ...createSection("discs-heading", discs.map(createDisc), limit),
  );
  if (kind && !artists.length && !discs.length) {
    const wanted = kind === ARTISTS_ONLY ? "artiste" : "disque";
    container.append(createMessage(`Aucun ${wanted} trouvé.`));
  }
  loadCovers(container);
}

async function readAlbums() {
  try {
    return [...(await loadAlbums()).albums.values()];
  } catch (error) {
    console.warn("Disques illisibles", error);
    return [];
  }
}

function findArtists(albums, query) {
  const counts = new Map();
  for (const { artist } of albums) {
    if (artist) counts.set(artist, (counts.get(artist) || 0) + 1);
  }
  const start = normalizeTitle(query);
  const rank = ({ artist }) => (normalizeTitle(artist).startsWith(start) ? 0 : 1);
  return [...counts]
    .filter(([artist]) => matchesQuery(artist, query))
    .map(([artist, count]) => ({ artist, count }))
    .sort((a, b) => rank(a) - rank(b) || a.artist.localeCompare(b.artist));
}

const findDiscs = (albums, query) =>
  albums
    .filter(({ title }) => title && matchesQuery(title, query))
    .sort((a, b) => a.title.localeCompare(b.title));

/** Titre, premiers résultats, et un bouton pour voir les autres. */
function createSection(headingName, buttons, limit) {
  if (!buttons.length) return [];
  const { heading, count } = render(headingName).refs;
  count.textContent = buttons.length;
  const hidden = buttons.slice(limit);
  if (!hidden.length) return [heading, ...buttons];
  const { more } = render("more-results").refs;
  more.textContent = `+ ${hidden.length} autres`;
  more.addEventListener("click", () => {
    const container = more.parentElement;
    more.replaceWith(...hidden);
    loadCovers(container);
  });
  return [heading, ...buttons.slice(0, limit), more];
}

function createArtist({ artist, count }) {
  const { button, name, detail } = render("artist").refs;
  name.textContent = artist;
  detail.textContent = `Artiste · ${count} ${plural("disque", count)}`;
  button.addEventListener("click", () => openDiscs({ artist }));
  return button;
}

function createDisc({ key, artist, title, tracks }) {
  const { button, name, detail } = render("disc-result").refs;
  button.prepend(createCover({ artist, title }, COVER_SIZE));
  name.textContent = title;
  const tunes = `${tracks.length} ${plural("morceau", tracks.length)}`;
  detail.textContent = `Disque · ${artist || "?"} · ${tunes}`;
  button.addEventListener("click", () => openDiscs({ artist, discKey: key }));
  return button;
}
