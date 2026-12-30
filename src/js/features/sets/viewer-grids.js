/** Grilles d'accords de la suite, aussi grandes que l'écran le permet, suivies pendant la lecture. */
import { findTune, getGrids, notify } from "../../bridges/common.js";
import {
  clearGridCursor,
  createGrid,
  followPlayback,
  listGridEvents,
  measureTune,
  openGridEditor,
  playAccompanied,
  removeChords,
  showGridCursor,
} from "../../bridges/sets.js";
import { togglePlayback } from "../../bridges/tune.js";
import { displayTitle } from "../../bridges/common.js";
import { getKeyLabel } from "../../shared/music/tune-keys.js";
import { findLargest } from "./layout.js";
import { createMessage, render } from "./templates.js";

const MIN_FONT_SIZE = 11;
const MIN_LARGEST_SIZE = 14;
const USUAL_BARS_PER_LINE = 4;
/** Largeur d'une mesure, en nombre de fois la taille du texte. */
const BAR_WIDTH = 4.2;

const getGrid = (tune) => {
  const [grid] = getGrids(tune);
  return grid?.m.length ? grid : null;
};

/** Rend la fonction qui redessine les grilles quand l'écran change de taille. */
export function showGrids({ tunes, body, refs, close }) {
  const draw = () => {
    const show = (fontSize) =>
      body.replaceChildren(
        ...tunes.map((tune, index) => createBlock(tune, index, fontSize, close)),
      );
    const barsPerLine = Math.max(
      ...tunes.map((tune) => getGrid(tune)?.k || 0),
      USUAL_BARS_PER_LINE,
    );
    const width = body.clientWidth || innerWidth;
    const largest = Math.max(MIN_LARGEST_SIZE, Math.round(width / (barsPerLine * BAR_WIDTH)));
    const fits = (fontSize) => {
      show(fontSize);
      return body.scrollHeight <= body.clientHeight + 1;
    };
    show(findLargest(MIN_FONT_SIZE, largest, fits));
    if (!tunes.length) body.append(createMessage("Aucun morceau."));
  };
  draw();
  refs.play.title = "Écouter les grilles";
  refs.play.setAttribute("aria-label", "Écouter les grilles");
  refs.play.addEventListener("click", () => playGrids(refs.play, tunes, body));
  return draw;
}

function createBlock(tune, index, fontSize, close) {
  const { block, ...refs } = render("viewer-tune").refs;
  const grid = getGrid(tune);
  refs.title.textContent = `${index + 1}. ${displayTitle(tune.title)}`;
  refs.key.textContent = getKeyLabel(tune);
  if (grid?.capo) refs.capo.textContent = ` · capo ${grid.capo}`;
  else refs.capo.remove();
  // Les grilles d'un autre musicien se regardent seulement.
  if (findTune(tune.id) !== tune) refs.edit.remove();
  refs.edit.addEventListener("click", () => {
    close();
    openGridEditor(tune.id);
  });
  for (const element of [refs.listen, refs.score, refs.kept]) element.remove();
  if (grid) {
    refs.grid.replaceWith(createGrid(grid, fontSize));
    refs.missing.remove();
  } else {
    refs.grid.remove();
    refs.missing.textContent = "Pas de grille pour ce morceau.";
  }
  return block;
}

function playGrids(button, tunes, body) {
  const playable = tunes.filter((tune) => tune.abc && getGrid(tune));
  if (!playable.length) {
    notify("Aucune grille à jouer dans cette suite.");
    return;
  }
  togglePlayback(button, "■", () => {
    const measures = playable.map(measureTune);
    followPlayback((played) => {
      clearGridCursor(body);
      if (!played || !measures[played.index]) return;
      const tune = playable[played.index];
      const block = body.children[tunes.indexOf(tune)];
      if (!block) return;
      const bar = showGridCursor(block, tune, measures[played.index], played.time);
      bar?.scrollIntoView({ block: "nearest" });
    });
    playAccompanied(
      playable.map(({ abc }) => removeChords(abc)),
      playable.map((tune, index) => listGridEvents(tune, measures[index])),
    );
  });
}
