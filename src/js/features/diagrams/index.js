/** Diagrammes d'accords : bandeau sous les grilles, favoris, éditeur d'accord. */
import { exposeStateToLegacy, exposeToLegacy } from "../../shared/legacy.js";
import { releaseGridCursor } from "../../shared/legacy-audio.js";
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
exposeStateToLegacy({
  DGON: linkState(settings, "areShown"),
  DGTUN: linkState(settings, "instrument"),
  DGFK: linkState(settings, "favoritesFollowKey"),
  DGFO: linkState(strip, "showsFavorites"),
  DGFE: linkState(strip, "removesFavorites"),
  DGKEY: linkState(strip, "key"),
});

exposeToLegacy({
  dgSave: saveSettings,
  dgPick: pickPosition,
  dgSvg: (name, frets) => drawChord(name, frets).outerHTML,
  dgSelHtml: () => toHtml(createInstrumentSelect()),
  dgStrip: (grid, showChord, isEditor, keyChords, usualChords) =>
    toHtml(createStrip(grid, { showChord, isEditor, keyChords, usualChords })),
  dgLong: (root, onLongPress) =>
    watchLongPress(root, { selector: "[data-dgn]", delay: CHORD_PRESS_DELAY }, (button) =>
      onLongPress(button.dataset.dgn),
    ),
  dgWasLong: wasLongPressed,
  dgFavL: listFavorites,
  dgFavEff: (favorite) => {
    const { name, position } = adaptFavorite(favorite);
    return { n: name, f: position };
  },
  dgFavRemove: removeFavorite,
  dgFavAttach: attachOldFavorites,
  chPrevA: playPosition,
  prevDetach: releaseGridCursor,
  dgEditor: ({ name, a, lock, okLabel, onOk, onFav } = {}) =>
    openChordEditor({
      name,
      frets: a,
      isLocked: lock,
      confirmLabel: okLabel,
      onConfirm: onOk,
      onFavoriteChange: onFav,
    }),
  dgChoose: choosePosition,
});
