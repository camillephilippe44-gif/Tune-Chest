/** « Souvent enchaîné avec » : d'après les pistes des disques de The Session. */
import { setTextOrRemove } from "../../shared/dom.js";
import { goToTab } from "../../shared/legacy.js";
import { openTuneInCatalog } from "../../shared/legacy-catalog.js";
import { displayTitle, getTunes, normalizeTitle, stopPlayback } from "../../shared/legacy.js";
import { readSettingText, writeSettingText } from "../../shared/storage.js";
import { findTuneDiscs, loadAlbums } from "./discs/albums.js";
import { createMessage, plural } from "./messages.js";
import { countNeighbours } from "./neighbour-counts.js";
import { describePopularity } from "./popularity.js";
import { setSearchText } from "./search/panel.js";
import { render } from "./templates.js";
import { loadSessionId, loadSessionTunes } from "./tunes.js";

const OPEN_KEY = "tc_pairs";
const OPEN = "1";
const CLOSED = "0";
const MAX_NEIGHBOURS = 8;
/** Morceau du catalogue → voisins déjà cherchés. */
const cache = new Map();

/** Remplit, sous la partition, l'emplacement marqué `data-tsx`. */
export async function showNeighbours(tune) {
  const findPlace = () => document.querySelector(`.tsx[data-tsx="${tune.id}"]`);
  if (!findPlace()) return;
  const sessionId = await loadSessionId(tune);
  const [neighbours, sessionTunes] = await Promise.all([
    readNeighbours(tune, sessionId),
    loadSessionTunes(),
  ]);
  const tunebooks = sessionTunes.get(String(sessionId))?.tb;
  const elements = [];
  if (tunebooks) elements.push(createMessage(describePopularity(tunebooks)));
  if (neighbours.length) elements.push(createList(neighbours));
  // La carte a pu être redessinée entre-temps.
  findPlace()?.replaceChildren(...elements);
}

async function readNeighbours({ id }, sessionId) {
  if (!sessionId) return [];
  if (!cache.has(id)) {
    try {
      cache.set(id, await findNeighbours(sessionId));
    } catch (error) {
      console.warn("Disques illisibles", error);
      return [];
    }
  }
  return cache.get(id);
}

async function findNeighbours(sessionId) {
  const discs = (await findTuneDiscs(sessionId)) || [];
  const { albums } = await loadAlbums();
  const counts = countNeighbours(sessionId, discs, albums);
  const sessionTunes = await loadSessionTunes();
  return [...counts]
    .map(([tuneId, { count, name }]) => {
      const record = sessionTunes.get(tuneId);
      const title = record?.title || displayTitle(name);
      return { tuneId, count, title, tunebooks: record?.tb || 0 };
    })
    .filter(({ title }) => title)
    .sort((a, b) => b.count - a.count || b.tunebooks - a.tunebooks)
    .slice(0, MAX_NEIGHBOURS);
}

function createList(neighbours) {
  const { details, ...refs } = render("neighbours").refs;
  refs.count.textContent = `(${neighbours.length})`;
  refs.list.append(...neighbours.map(createButton));
  details.open = readSettingText(OPEN_KEY) === OPEN;
  details.addEventListener("toggle", () => {
    writeSettingText(OPEN_KEY, details.open ? OPEN : CLOSED);
  });
  return details;
}

function createButton({ tuneId, title, count }) {
  const { button, ...refs } = render("neighbour").refs;
  const owned = getTunes().find(
    (tune) => String(tune.tsid) === tuneId || normalizeTitle(tune.title) === normalizeTitle(title),
  );
  setTextOrRemove(refs.owned, owned && "✓");
  refs.title.textContent = title;
  refs.count.textContent = count;
  const recordings = `${count} ${plural("enregistrement", count)} où ils s’enchaînent`;
  button.title = owned ? `${recordings} · déjà dans ton catalogue` : recordings;
  button.addEventListener("click", () => {
    stopPlayback();
    if (owned) openTuneInCatalog(owned);
    else searchTitle(title);
  });
  return button;
}

function searchTitle(title) {
  setSearchText(title);
  goToTab("add");
}
