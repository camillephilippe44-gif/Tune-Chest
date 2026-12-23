/** Bandeau « ▦ Diagrammes », sous une grille d'accords. */
import { readFrets, getOpenStrings } from "../../shared/legacy-chords.js";
import { drawChord } from "./chord-drawing.js";
import { countUnattached, listAdaptedFavorites, listFavorites } from "./favorites.js";
import { listGridChords, pickPosition } from "./positions.js";
import { settings, strip } from "./settings.js";
import { fillInstruments, render } from "./templates.js";

const ADD_TITLE = "Touche : ajouter à la mesure · appui long : autres positions";
const VIEW_TITLE = "Appui long : autres positions";
const ADD_HELP =
  "Touche un diagramme pour l’ajouter à la mesure sélectionnée · appui long pour choisir une autre position.";
const VIEW_HELP = "Appui long sur un diagramme pour choisir une autre position.";

/**
 * `showChord` écrit un accord comme la grille l'affiche ; `isEditor` ajoute les favoris et la création.
 * `keyChords` : accords de la tonalité ; `usualChords` : accords que la personne utilise souvent.
 */
export function createStrip(grid, { showChord, isEditor, keyChords = [], usualChords = [] }) {
  const { content, refs } = render("strip");
  fillInstruments(refs.instrument);
  if (isEditor) {
    const count = listFavorites().length;
    refs.showFavorites.textContent = count ? `★ Favoris (${count})` : "★ Favoris";
    refs.showFavorites.classList.toggle("p", strip.showsFavorites);
  } else {
    refs.showFavorites.remove();
    refs.create.remove();
  }

  if (isEditor && strip.showsFavorites) refs.favorites.replaceWith(createFavorites(keyChords));
  else refs.favorites.remove();

  if (isEditor && usualChords.length) {
    refs.usual.append(...usualChords.map((name) => createChordButton(grid, name, ADD_TITLE)));
  } else {
    for (const element of [refs.usualTitle, refs.usual, refs.gridTitle]) element.remove();
  }
  fillGridChords(refs, grid, showChord, isEditor);
  return content;
}

function fillGridChords(refs, grid, showChord, isEditor) {
  const names = listGridChords(grid, showChord);
  if (!names.length) {
    refs.chords.remove();
    refs.help.replaceWith(render("empty-strip").content);
    return;
  }
  const title = isEditor ? ADD_TITLE : VIEW_TITLE;
  refs.chords.append(...names.map((name) => createChordButton(grid, name, title)));
  refs.help.textContent = isEditor ? ADD_HELP : VIEW_HELP;
}

function createChordButton(grid, name, title) {
  const { button } = render("chord").refs;
  button.dataset.dgn = name;
  button.title = title;
  const frets = pickPosition(grid, name);
  if (frets) {
    button.append(drawChord(name, frets));
  } else {
    const { content, refs } = render("unknown-chord");
    refs.name.textContent = name;
    button.append(content);
  }
  return button;
}

function createFavorites(keyChords) {
  if (!listFavorites().length) return render("no-favorite").content;
  const { content, refs } = render("favorites");
  const { removesFavorites } = strip;
  if (strip.key) fillKeyOptions(refs);
  else refs.key.remove();

  const buttons = listAdaptedFavorites(keyChords).map(createFavoriteButton).filter(Boolean);
  refs.list.append(...buttons);
  refs.help.textContent = removesFavorites
    ? "Touche un favori pour le retirer."
    : "Les accords de la tonalité du morceau passent en premier.";
  refs.manage.textContent = removesFavorites ? "✔ Terminé" : "✏️ Gérer";
  return content;
}

function fillKeyOptions(refs) {
  const { favoritesFollowKey } = settings;
  refs.followsKey.toggleAttribute("checked", favoritesFollowKey);
  const count = countUnattached();
  if (favoritesFollowKey && count) {
    const label = count > 1 ? "anciens favoris" : "ancien favori";
    refs.attach.textContent = `📌 Rattacher ${count} ${label} à cette tonalité`;
  } else {
    refs.attach.remove();
  }
}

function createFavoriteButton({ name, position, movedFrom, index, isInKey }) {
  const frets = readFrets(position, getOpenStrings(settings.instrument).length);
  if (!frets) return null;
  const { button } = render("chord").refs;
  button.dataset.dgf = index;
  button.classList.toggle("is-out-of-key", !isInKey);
  button.classList.toggle("is-removable", strip.removesFavorites);
  button.classList.toggle("is-moved", Boolean(movedFrom));
  button.title = getFavoriteTitle(movedFrom);
  button.append(drawChord(name, frets));
  return button;
}

function getFavoriteTitle(movedFrom) {
  if (strip.removesFavorites) return "Retirer des favoris";
  if (!movedFrom) return "Ajouter à la mesure";
  return `Position de ${movedFrom}, adaptée à la tonalité · ajouter à la mesure`;
}
