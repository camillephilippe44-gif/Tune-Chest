/**
 * Onglet « Chansons » : les siennes et celles de ses groupes, chacune une seule fois ; dans
 * « À apprendre », les marquées.
 */
import {
  canUseBandSpace,
  getActiveTab,
  getSongs,
  normalizeTitle,
  openTab,
  refreshNavigation,
  showScreen,
} from "../../bridges/common.js";
import { listBandsWithSongs } from "../../bridges/songs.js";
import { buildSongCard } from "./song-card.js";
import {
  chooseVersion,
  EVERYWHERE,
  filterByPlace,
  groupByTitle,
  listPlaces,
  OWN,
} from "./song-places.js";
import { render } from "./templates.js";

const LEARNING_TAB = "learnsongs";
const NOTHING_TO_LEARN =
  "Aucune chanson à apprendre pour l’instant. Dans Chansons, touche ⋯ sur une chanson, puis" +
  " « À apprendre ».";

let searchText = "";
/** Endroit choisi au-dessus de la liste (song-places.js). */
let placeId = EVERYWHERE;

/** L'écran affiché est-il une liste de chansons, à redessiner après un changement ? */
export const isSongsTab = () => ["songs", LEARNING_TAB].includes(getActiveTab());
const isLearningTab = () => getActiveTab() === LEARNING_TAB;

export function showSongs() {
  const { content, refs } = render(isLearningTab() ? "songs-to-learn" : "songs");
  refs.search.value = searchText;
  refs.search.addEventListener("input", () => {
    searchText = refs.search.value;
    drawScreen(refs);
  });
  refs.create?.addEventListener("click", () => openTab("newsong"));
  drawScreen(refs);
  showScreen(content);
}

function matchesSearch({ title, sub, auth }) {
  const words = normalizeTitle(searchText);
  return !words || normalizeTitle(`${title} ${sub || ""} ${auth || ""}`).includes(words);
}

function listSearchedPlaces() {
  if (isLearningTab())
    return listPlaces(
      getSongs().filter(({ learn }) => learn),
      [],
    );
  const bands = canUseBandSpace() ? listBandsWithSongs() : [];
  return listPlaces(getSongs(), bands).filter(({ id, songs }) => id === OWN || songs.length);
}

function drawScreen(refs) {
  const places = listSearchedPlaces();
  if (!places.some(({ id }) => id === placeId)) placeId = EVERYWHERE;
  refs.intro?.toggleAttribute(
    "hidden",
    places.some(({ songs }) => songs.length),
  );
  if (refs.places) drawFilters(refs.places, places, () => drawScreen(refs));

  const entries = filterByPlace(groupByTitle(places), isLearningTab() ? EVERYWHERE : placeId);
  const found = entries.filter(({ versions }) => versions.some(({ song }) => matchesSearch(song)));
  refs.list.replaceChildren(
    ...found.map((entry) => createEntryCard(entry, places.length > 1)),
    ...(found.length ? [] : [createEmptyMessage(entries.length > 0 || placeId !== EVERYWHERE)]),
  );
}

/** Toutes, les siennes, ou celles d'un groupe. Rien à choisir quand aucun groupe n'a de chanson. */
function drawFilters(container, places, redraw) {
  container.hidden = places.length < 2;
  const choices = [{ id: EVERYWHERE, name: "Toutes" }, ...places];
  container.replaceChildren(
    ...choices.map(({ id, name }) => {
      const button = createPlaceButton({ id, name }, id === placeId);
      button.addEventListener("click", () => {
        placeId = id;
        redraw();
      });
      return button;
    }),
  );
}

function createPlaceButton({ id, name }, isChosen) {
  const { button } = render("song-place").refs;
  const isBand = id !== EVERYWHERE && id !== OWN;
  button.textContent = isBand ? `👥 ${name}` : name;
  button.classList.toggle("notr", isBand);
  button.classList.toggle("on", isChosen);
  button.setAttribute("aria-pressed", isChosen);
  return button;
}

/** `showsPlaces` : dit où est la chanson ; toucher un autre endroit montre sa version. */
function createEntryCard(entry, showsPlaces) {
  const show = ({ place, song }) => {
    const { content, refs } = createCard(song);
    if (showsPlaces)
      refs.actions.before(createPlaces(entry, place, (other) => replace(refs.card, other)));
    return content;
  };
  const replace = (card, version) => card.replaceWith(show(version));
  return show(chooseVersion(entry, placeId));
}

function createPlaces({ versions }, shownPlace, onChoose) {
  const { places } = render("song-places").refs;
  for (const version of versions) {
    const button = createPlaceButton(version.place, version.place === shownPlace);
    button.disabled = versions.length === 1;
    button.addEventListener("click", () => onChoose(version));
    places.append(button);
  }
  return places;
}

const createCard = (song) => buildSongCard(song, redrawSongs, { showsLearned: isLearningTab() });

function redrawSongs() {
  showSongs();
  refreshNavigation();
}

function createEmptyMessage(hasSongs) {
  const { content, refs } = render("no-song");
  const noSong = isLearningTab()
    ? NOTHING_TO_LEARN
    : "Aucune chanson pour l’instant : crée la première avec ＋ Nouvelle.";
  refs.message.textContent = hasSongs ? "Aucune chanson ne correspond." : noSong;
  return content;
}
