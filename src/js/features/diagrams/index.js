/** Diagrammes d'accords : bandeau sous les grilles, favoris, éditeur d'accord. */
import { provide, provideState } from "../../bridges/registry.js";
import { releaseGridCursor } from "../../bridges/audio.js";
import { toHtml } from "../../shared/dom.js";
import { drawChord } from "./chord-drawing.js";
import { choosePosition, openChordEditor } from "./editor.js";
import { adaptFavorite, attachOldFavorites, listFavorites, removeFavorite } from "./favorites.js";
import { playPosition } from "./listen.js";
import { wasLongPressed, watchLongPress } from "./long-press.js";
import { pickPosition } from "./positions.js";
import { saveSettings, settings, strip } from "./settings.js";
import { createStrip } from "./strip.js";
import { createInstrumentSelect } from "./templates.js";

const CHORD_PRESS_DELAY = 480;

const linkState = (state, name) => ({
  get: () => state[name],
  set: (value) => {
    state[name] = value;
  },
});

// Lus et changés par les grilles, les feuilles des groupes et la recherche.
provideState({
  areDiagramsShown: linkState(settings, "areShown"),
  diagramInstrument: linkState(settings, "instrument"),
  favoritesFollowKey: linkState(settings, "favoritesFollowKey"),
  showsFavoriteDiagrams: linkState(strip, "showsFavorites"),
  removesFavoriteDiagrams: linkState(strip, "removesFavorites"),
  diagramKey: linkState(strip, "key"),
});

provide({
  saveDiagramSettings: saveSettings,
  pickDiagram: pickPosition,
  drawDiagram: (name, frets) => drawChord(name, frets).outerHTML,
  createInstrumentSelect: () => toHtml(createInstrumentSelect()),
  createDiagramStrip: (grid, showChord, isEditor, keyChords, usualChords) =>
    toHtml(createStrip(grid, { showChord, isEditor, keyChords, usualChords })),
  watchDiagramLongPress: (root, onLongPress) =>
    watchLongPress(root, { selector: "[data-dgn]", delay: CHORD_PRESS_DELAY }, (button) =>
      onLongPress(button.dataset.dgn),
    ),
  wasDiagramLongPressed: wasLongPressed,
  listFavoriteDiagrams: listFavorites,
  adaptFavoriteDiagram: (favorite) => {
    const { name, position } = adaptFavorite(favorite);
    return { n: name, f: position };
  },
  removeFavoriteDiagram: removeFavorite,
  attachOldFavoriteDiagrams: attachOldFavorites,
  playPosition,
  openDiagramEditor: ({ name, a, lock, okLabel, onOk, onFav } = {}) =>
    openChordEditor({
      name,
      frets: a,
      isLocked: lock,
      confirmLabel: okLabel,
      onConfirm: onOk,
      onFavoriteChange: onFav,
    }),
  choosePosition,
});
