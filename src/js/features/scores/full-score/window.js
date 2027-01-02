/** Partition d'un morceau en plein écran : réglages, lecture, zoom à deux doigts. */
import { loadTemplates } from "../../../shared/dom.js";
import { displayTitle, findTune, stopPlayback } from "../../../bridges/common.js";
import {
  getShownAbc,
  playWithScore,
  preparePlayback,
  redrawTunes,
  updateWakeLock,
} from "../../../bridges/scores.js";
import { hasModifier, isPressingButton, isWritingSpace } from "../../../shared/keyboard.js";
import { createInstrumentSelect, setInstrument } from "../../../bridges/diagrams.js";
import { togglePlayback } from "../../../bridges/tune.js";
import { enablePinchZoom } from "../../../shared/pinch-zoom.js";
import { areBarNumbersShown, showBarNumbers } from "../../../shared/score-view/bar-numbers.js";
import { rememberDrawnScore } from "../../../shared/score-view/drawn-scores.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import {
  createDiagramList,
  drawDiagramsOnScore,
  getChosenPositions,
  NONE,
  ON_SCORE,
  ON_TOP,
} from "../score-diagrams.js";
import { drawFullScore, prepareAbc } from "./drawing.js";
import {
  changeSize,
  DEFAULT_SETTINGS,
  readChoice,
  readSettings,
  writeSettings,
} from "./settings.js";
import windowHtml from "./window.html";

const render = loadTemplates(windowHtml);
const RESIZE_DELAY = 200;
const PLAYING = "■";
const ALL_CHORDS = { hasChords: true };
let closeCurrent = null;

export function openFullScore(tuneId) {
  const tune = findTune(tuneId);
  if (!tune?.abc) return;
  stopPlayback();
  closeCurrent?.();
  const { content, refs } = render("full-score");
  let settings = readSettings();
  let visual = null;
  showHeading(refs.heading, tune);
  document.body.append(content);
  enablePinchZoom(refs.scroller);

  const instrument = createInstrumentSelect();
  instrument.addEventListener("change", () => {
    setInstrument(instrument.value);
    draw();
  });
  refs.instrument.append(instrument);

  function draw() {
    showSettings(refs, settings);
    refs.reduced.hidden = true;
    try {
      const abc = prepareAbc(tune, settings);
      const drawn = drawFullScore(refs.paper, abc, settings, refs.scroller.clientWidth);
      visual = drawn.visual;
      refs.reduced.hidden = !drawn.isReduced;
      showDiagrams();
      preparePlayback(visual);
      // Toucher une note joue à partir d'elle (js/features/playback/).
      rememberDrawnScore(refs.paper, {
        playFrom: (time) => playWithScore(tune, visual, time),
      });
    } catch (error) {
      console.warn("Partition illisible", error);
      refs.paper.textContent = "Impossible d’afficher la partition.";
    }
  }
  function showDiagrams() {
    const { dg: place } = settings;
    const positions = getChosenPositions(tune);
    const abc = getShownAbc(tune, ALL_CHORDS);
    const list = place === ON_TOP ? createDiagramList(abc, positions) : [];
    refs.diagrams.replaceChildren(...list);
    refs.diagrams.hidden = !list.length;
    refs.instrument.hidden = place === NONE;
    if (place === ON_SCORE) drawDiagramsOnScore(refs.paper, positions);
  }
  function change(changes) {
    settings = { ...settings, ...changes };
    // Sur la partition, un diagramme se lit avec le nom de son accord ; l'un ne va pas sans l'autre.
    if (changes.dg === ON_SCORE) settings.ch = true;
    if (changes.ch === false && settings.dg === ON_SCORE) settings.dg = NONE;
    writeSettings(settings);
    stopPlayback();
    draw();
  }
  function showOptions(isShown) {
    refs.options.hidden = !isShown;
    refs.awake.hidden = isShown;
    refs.settings.classList.toggle("on", isShown);
    refs.settings.setAttribute("aria-expanded", isShown);
  }
  const togglePlay = () => togglePlayback(refs.play, PLAYING, () => playWithScore(tune, visual));

  refs.play.addEventListener("click", togglePlay);
  refs.settings.addEventListener("click", () => showOptions(refs.options.hidden));
  refs.done.addEventListener("click", () => showOptions(false));
  refs.reset.addEventListener("click", () => change(DEFAULT_SETTINGS));
  refs.close.addEventListener("click", close);
  refs.options.addEventListener("click", ({ target }) => {
    const button = target.closest("button[data-setting]");
    if (!button) return;
    const { setting, value } = button.dataset;
    change({ [setting]: readChoice(setting, value) });
  });
  // Le même choix que dans les réglages : il vaut pour toutes les partitions.
  refs.barNumbers.checked = areBarNumbersShown();
  refs.barNumbers.addEventListener("change", () => {
    showBarNumbers(refs.barNumbers.checked);
    stopPlayback();
    draw();
    redrawTunes();
  });
  refs.options.addEventListener("change", ({ target }) => {
    if (target.dataset.setting) change({ [target.dataset.setting]: target.checked });
  });

  document.addEventListener("keydown", readKey, true);
  const stopWatchingSize = watchWidth(draw);
  closeCurrent = close;
  enterFullscreen(refs.window);
  draw();
  updateWakeLock();

  function close() {
    stopPlayback();
    document.removeEventListener("keydown", readKey, true);
    stopWatchingSize();
    if (document.fullscreenElement === refs.window) document.exitFullscreen().catch(() => {});
    refs.window.remove();
    closeCurrent = null;
  }
  function readKey(event) {
    const { key } = event;
    // ⌘ + et ⌘ − agrandissent la page du navigateur.
    if (hasModifier(event) || isPressingButton(event)) return;
    if (key === "Escape") {
      // Prévient les raccourcis généraux (js/features/keyboard/) que c'est fait.
      event.preventDefault();
      if (refs.options.hidden) close();
      else showOptions(false);
    } else if (key === " " && !isWritingSpace(event)) {
      event.preventDefault();
      togglePlay();
    } else if (key === "+" || key === "=") change({ sz: changeSize(settings, 1) });
    else if (key === "-") change({ sz: changeSize(settings, -1) });
  }
}

function showHeading(heading, tune) {
  const { content, refs } = render("score-heading");
  refs.title.textContent = displayTitle(tune.title);
  if (tune.comp) refs.composer.textContent = ` (${tune.comp})`;
  refs.key.textContent = getKeyLabel(tune);
  heading.append(content);
}

function showSettings({ window: element, options }, settings) {
  element.classList.toggle("is-paper", settings.bg === "p");
  for (const button of options.querySelectorAll("button[data-setting]")) {
    const isChosen = String(settings[button.dataset.setting]) === button.dataset.value;
    button.classList.toggle("on", isChosen);
    button.setAttribute("aria-pressed", isChosen);
  }
  for (const box of options.querySelectorAll("input[data-setting]")) {
    box.checked = Boolean(settings[box.dataset.setting]);
  }
}

/** Redessine quand la largeur change, par exemple quand l'appareil est tourné. */
function watchWidth(draw) {
  let width = innerWidth;
  let timer = 0;
  const check = () => {
    if (innerWidth === width) return;
    width = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(draw, RESIZE_DELAY);
  };
  addEventListener("resize", check);
  return () => {
    clearTimeout(timer);
    removeEventListener("resize", check);
  };
}

/** L'iPhone ne permet pas le plein écran du navigateur. */
function enterFullscreen(element) {
  if (/iPhone|iPod/.test(navigator.userAgent)) return;
  element.requestFullscreen?.().catch(() => {});
}
