/** Rubrique « 💿 Discographie » d'un morceau : les disques où il est joué, dans toute l'appli. */
import { setTextOrRemove } from "../../../shared/dom.js";
import { createSessionCredit } from "../../../shared/session-credit/session-credit.js";
import { displayTitle, getActiveTab, normalizeTitle } from "../../../bridges/common.js";
import { createOneillCredit, ONEILL } from "../oneill/oneill.js";
import { createMessage, plural } from "../messages.js";
import { render } from "../templates.js";
import { loadSessionId, loadSessionTunes, THE_SESSION as SESSION_SOURCE } from "../tunes.js";
import { findTuneDiscs, getAlbumKey, loadAlbums } from "./albums.js";
import { findPlace, listDistinctDiscs } from "./place-on-disc.js";
import { openDiscs } from "./state.js";

const THE_SESSION = "https://thesession.org/tunes";
const DISCS_AT_ONCE = 12;
const NOT_LINKED =
  "Ce morceau n’est pas relié à The Session (pas de base chargée, ou titre différent).";
const NO_DISCS =
  "Aucun disque connu pour ce morceau. Si la discographie n’est pas encore chargée : " +
  "⚙️ Réglages → 🗄 Bases de recherche.";

/** Morceaux dont la rubrique est ouverte : elle le reste quand l'écran se redessine. */
const opened = new Set();
/** Morceaux dont tous les disques sont montrés. */
const complete = new Set();

/** Le même morceau s'ouvre à part dans chaque onglet. */
const getKey = ({ title, key }) => [getActiveTab(), normalizeTitle(title), key || ""].join("|");

/** Bouton « 💿 Discographie » et sa rubrique. `onLeave` : fermer la fenêtre d'où l'on part. */
export function createTuneDiscsButton(tune, options) {
  const { content, refs } = render("tune-discs-toggle");
  const key = getKey(tune);
  const draw = () => {
    const isOpen = opened.has(key);
    refs.arrow.textContent = isOpen ? "▴" : "▾";
    refs.button.setAttribute("aria-expanded", String(isOpen));
    refs.panel.replaceChildren(...(isOpen ? [createTuneDiscs(tune, options)] : []));
  };
  refs.button.addEventListener("click", () => {
    if (!opened.delete(key)) opened.add(key);
    draw();
  });
  // Dans une carte qui se replie quand on la touche, la rubrique garde ses propres boutons.
  refs.box.addEventListener("click", (event) => event.stopPropagation());
  if (tune.src === SESSION_SOURCE) refs.box.append(createSessionCredit(tune.tsid));
  if (tune.src === ONEILL) refs.box.append(createOneillCredit());
  draw();
  return content;
}

/** La liste seule ; elle se remplit dès que les bases sont lues. */
export function createTuneDiscs(tune, { onLeave = () => {} } = {}) {
  const { section, count, search, list, link } = render("tune-discs").refs;
  link.href = `${THE_SESSION}/search?q=${encodeURIComponent(tune.title)}`;
  fill();
  return section;

  async function fill() {
    const sessionId = await loadSessionId(tune);
    if (sessionId) link.href = `${THE_SESSION}/${sessionId}`;
    const found = sessionId ? await findTuneDiscs(sessionId) : null;
    if (!found?.length) {
      count.remove();
      list.replaceChildren(createMessage(sessionId ? NO_DISCS : NOT_LINKED));
      return;
    }
    const discs = listDistinctDiscs(found);
    count.textContent = `${discs.length} ${plural("enregistrement", discs.length)}`;
    const rows = discs.map((disc) => createDisc(disc, onLeave));
    showRows({ list, search }, rows, getKey(tune));
    addPlaces(rows, sessionId);
  }
}

/** Une longue liste commence par ses premiers disques, avec une recherche. */
function showRows({ list, search }, rows, key) {
  const toElements = (shown) => shown.map(({ row }) => row);
  if (rows.length <= DISCS_AT_ONCE) {
    search.remove();
    list.replaceChildren(...toElements(rows));
    return;
  }
  const { more } = render("tune-discs-more").refs;
  more.textContent = `Voir les ${rows.length} enregistrements`;
  const draw = () => {
    const text = normalizeTitle(search.value);
    const isWanted = ({ disc }) => normalizeTitle(`${disc.artist} ${disc.title}`).includes(text);
    const found = text ? rows.filter(isWanted) : rows;
    const showsAll = text || complete.has(key);
    const shown = toElements(showsAll ? found : found.slice(0, DISCS_AT_ONCE));
    list.replaceChildren(...(shown.length ? shown : ["Aucun résultat."]), showsAll ? "" : more);
  };
  more.addEventListener("click", () => {
    complete.add(key);
    draw();
  });
  search.addEventListener("input", draw);
  search.hidden = false;
  draw();
}

function createDisc(disc, onLeave) {
  const { artist, title, number } = disc;
  const { row, ...refs } = render("tune-disc").refs;
  refs.title.textContent = title || "?";
  setTextOrRemove(refs.artist, artist);
  setTextOrRemove(refs.track, number && `Piste ${number}`);
  const leaveTo = (destination) => {
    const origin = getActiveTab();
    onLeave();
    openDiscs({ ...destination, origin });
  };
  refs.title.addEventListener("click", () => leaveTo({ artist, discKey: getAlbumKey(disc) }));
  refs.artist.addEventListener("click", () => leaveTo({ artist }));
  return { row, refs, disc };
}

/** Les enchaînements demandent toute la discographie, plus longue à lire : ils arrivent après. */
async function addPlaces(rows, sessionId) {
  try {
    const [{ albums }, sessionTunes] = await Promise.all([loadAlbums(), loadSessionTunes()]);
    const getName = ({ tuneId, name }) =>
      displayTitle(sessionTunes.get(String(tuneId))?.title || name || "");
    for (const { refs, disc } of rows) {
      const tracks = albums.get(getAlbumKey(disc))?.tracks || [];
      showPlace(refs, findPlace(tracks, sessionId, disc.number, getName));
    }
  } catch (error) {
    console.warn("Enchaînements illisibles", error);
  }
}

/** « 2ᵉ sur 3 » et « Reel A → Reel B → Reel C », le morceau en gras. */
function showPlace({ rank, rankBox, medley }, place) {
  if (!place) return;
  const { names, isOrdered } = place;
  rank.textContent = describeRank(place);
  rankBox.hidden = false;
  names.forEach((name, index) => {
    const element = document.createElement(index === place.rank - 1 ? "b" : "span");
    element.textContent = name;
    if (index) medley.append(isOrdered ? " → " : " · ");
    medley.append(element);
  });
  medley.hidden = false;
}

function describeRank({ names, rank, isOrdered }) {
  if (isOrdered) return `morceau ${rank} sur ${names.length}`;
  return names.length === 2 ? "avec un autre" : `avec ${names.length - 1} autres`;
}
