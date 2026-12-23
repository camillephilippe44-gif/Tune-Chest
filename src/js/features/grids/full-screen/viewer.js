/** Grille en plein écran, « pour jouer » : aussi grande que l'écran le permet, suivie pendant la lecture. */
import { setTextOrRemove } from "../../../shared/dom.js";
import {
  displayTitle,
  findTune,
  getTempo,
  notify,
  saveData,
  setTempo,
  stopPlayback,
} from "../../../shared/legacy.js";
import { parseChord } from "../../../shared/legacy-chords.js";
import {
  areDiagramsShown,
  chooseChordPosition,
  setInstrument,
  toggleDiagrams,
  watchChordPress,
} from "../../../shared/legacy-diagrams.js";
import {
  countUse,
  createCountInButton,
  createMelodyButton,
  createViewerStrip,
  followTime,
  isLooping,
  playWithChords,
  setLooping,
} from "../../../shared/legacy-grids.js";
import { enablePinchZoom } from "../../../shared/pinch-zoom.js";
import { transposeChord } from "../../../shared/music/chord-names.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { fillCapos, setCapo } from "../capo.js";
import { createBarGrid } from "../drawing/bar-grid.js";
import { createLevelSelect } from "../drawing/level-select.js";
import { createOriginBadge } from "../drawing/origin-badge.js";
import { openGridEditor } from "../editor/window.js";
import { getBarsPerLine } from "../model/blocks.js";
import { simplifyChord } from "../model/chord-name.js";
import { applyMeter, BY_HAND, getOrigin, listGrids, setGrids } from "../model/tune-grids.js";
import { listChordEvents } from "../playback/chord-events.js";
import { clearCursor, showCursor } from "../playback/cursor.js";
import { setDiagonal, settings } from "../settings.js";
import { render } from "../templates.js";
import { createVersionButtons } from "../version-buttons.js";
import { fitToScreen } from "./fit-to-screen.js";
import { measureScore } from "../score/measure-score.js";

const LAST_CAPO = 7;
const REDRAW_DELAY = 250;
const FIELDS = "input, select, textarea";

/** `subject` : identifiant d'un morceau, ou le morceau d'un autre musicien, qu'on ne peut que lire. */
export function openGridViewer(subject, { version = 0, startsNow = false } = {}) {
  countUse("a:gridview");
  const isReadOnly = typeof subject === "object";
  const tune = isReadOnly ? subject : findTune(subject);
  if (!tune?.grid?.m) return;
  stopPlayback();
  document.getElementById("svmod")?.remove();
  applyMeter(tune);
  const { dialog, ...refs } = render("grid-viewer").refs;
  const score = tune.abc ? measureScore(tune.abc) : null;
  let index = Math.max(0, Math.min(version, listGrids(tune).length - 1));
  const getGrid = () => listGrids(tune)[index];
  const save = () => {
    if (!isReadOnly) saveData();
  };

  // Grille
  const draw = () => {
    const grid = getGrid();
    const strip = areDiagramsShown() ? [createStrip(grid)] : [];
    fitToScreen(refs.body, getBarsPerLine(grid), (textSize) => [
      ...strip,
      createBarGrid(grid, { textSize }),
    ]);
  };
  const showVersions = () => {
    fillHeading(refs, tune, getGrid());
    const grids = listGrids(tune);
    refs.versions.hidden = grids.length < 2;
    const { content, refs: found } = render("grid-viewer-versions");
    const choose = (chosen) => {
      stopPlayback();
      index = chosen;
      showVersions();
      draw();
    };
    found.buttons.append(...createVersionButtons(grids, index, choose, { showsOrigin: true }));
    if (index === 0 || isReadOnly) found.makeFavorite.remove();
    found.makeFavorite.addEventListener("click", () => {
      const others = grids.filter((grid) => grid !== getGrid());
      setGrids(tune, [getGrid(), ...others]);
      save();
      choose(0);
    });
    refs.versions.replaceChildren(content);
  };

  // Lecture
  const player = createPlayer(refs, {
    start() {
      setTempo(refs.tempo.value);
      followTime((time) => {
        clearCursor(refs.body);
        if (time < 0) return;
        const { element } = showCursor(refs.body, {
          grid: getGrid(),
          score,
          time,
          partCount: tune.parts,
        });
        element?.scrollIntoView({ block: "nearest" });
      });
      playWithChords(tune.abc, listChordEvents(getGrid(), score));
    },
    canPlay: () => Boolean(score),
  });

  fillCapos(refs.capo, LAST_CAPO, (capo) => (capo ? `Capo ${capo}` : "Sans capo"));
  refs.capo.addEventListener("change", () => {
    setCapo(getGrid(), refs.capo.value);
    save();
    showVersions();
    draw();
  });
  refs.title.textContent = displayTitle(tune.title);
  setTextOrRemove(refs.composer, tune.comp && ` (${tune.comp})`);
  refs.level.replaceWith(createLevelSelect(draw));
  refs.soundButtons.replaceWith(createCountInButton(), createMelodyButton());
  refs.tempoValue.textContent = getTempo();
  refs.tempo.value = getTempo();
  refs.tempo.addEventListener("input", () => setTempo(refs.tempo.value));
  mountToggle(
    refs.diagonals,
    () => settings.isDiagonal,
    () => {
      setDiagonal(!settings.isDiagonal);
      draw();
    },
  );
  mountToggle(refs.diagrams, areDiagramsShown, () => {
    toggleDiagrams();
    draw();
  });
  mountToggle(refs.loop, isLooping, () => {
    setLooping(!isLooping());
    if (player.isPlaying()) player.restart();
  });

  const close = openWindow(dialog, { draw, togglePlayback: player.toggle });
  refs.close.addEventListener("click", close);
  if (isReadOnly) refs.edit.remove();
  refs.edit.addEventListener("click", () => {
    close();
    openGridEditor(subject, index);
  });
  enablePinchZoom(refs.body);
  watchDiagrams(refs.body, { getGrid, save, draw });
  showVersions();
  draw();
  if (startsNow) player.toggle();
}

function fillHeading(refs, tune, grid) {
  refs.key.textContent = getKeyLabel(tune) + (grid.capo ? ` · capo ${grid.capo}` : "");
  refs.capo.value = grid.capo || 0;
  refs.origin.replaceChildren(...(getOrigin(grid) === BY_HAND ? [] : [createOriginBadge(grid)]));
}

/** Diagrammes des accords tels qu'on les voit : capo et niveau d'affichage compris. */
function createStrip(grid) {
  const strip = document.createElement("div");
  strip.append(
    createViewerStrip(grid, (chord) =>
      simplifyChord(transposeChord(chord, -(grid.capo || 0)), settings.chordLevel, parseChord),
    ),
  );
  return strip;
}

function watchDiagrams(body, { getGrid, save, draw }) {
  body.addEventListener("change", ({ target }) => {
    if (!target.matches("[data-dgsel]")) return;
    setInstrument(target.value);
    draw();
  });
  watchChordPress(body, (chord) =>
    chooseChordPosition(getGrid(), chord, () => {
      save();
      draw();
    }),
  );
}

/** Bouton allumé ou éteint. */
function mountToggle(button, isOn, toggle) {
  const update = () => button.classList.toggle("p", isOn());
  update();
  button.addEventListener("click", () => {
    toggle();
    update();
  });
}

/** Deux boutons : le petit sert quand le téléphone est à l'horizontale. */
function createPlayer({ play, playSmall }, { start, canPlay }) {
  const isPlaying = () => play.dataset.pl === "1";
  const restart = () => {
    if (!canPlay()) {
      notify("Pas de partition à lire.");
      return;
    }
    stopPlayback();
    start();
    play.textContent = "■ Stop";
    playSmall.textContent = "■";
    play.dataset.pl = "1";
  };
  const toggle = () => (isPlaying() ? stopPlayback() : restart());
  play.addEventListener("click", toggle);
  playSmall.addEventListener("click", toggle);
  return { isPlaying, restart, toggle };
}

/** Affiche la fenêtre, suit le clavier et la taille de l'écran. Rend la fonction qui la ferme. */
function openWindow(dialog, { draw, togglePlayback }) {
  let timer = null;
  const redrawLater = () => {
    clearTimeout(timer);
    timer = setTimeout(draw, REDRAW_DELAY);
  };
  const readKey = (event) => {
    if (event.key !== " " || event.target.matches?.(FIELDS)) return;
    event.preventDefault();
    togglePlayback();
  };
  const stopListening = () => {
    clearTimeout(timer);
    window.removeEventListener("resize", redrawLater);
    document.removeEventListener("keydown", readKey);
  };
  // La fenêtre peut aussi être retirée par l'ancien code.
  new MutationObserver((changes, observer) => {
    if (dialog.isConnected) return;
    observer.disconnect();
    stopListening();
  }).observe(document.body, { childList: true });
  document.body.append(dialog);
  window.addEventListener("resize", redrawLater);
  document.addEventListener("keydown", readKey);
  return () => {
    stopPlayback();
    followTime(null);
    dialog.remove();
  };
}
