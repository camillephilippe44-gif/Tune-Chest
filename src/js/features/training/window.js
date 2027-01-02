/** Fenêtre « S'entraîner » : la partition entière d'un morceau, ou celles d'une suite. */
import { stopPlayback } from "../../bridges/common.js";
import {
  setPlaybackSpeed,
  stopFollowing,
  togglePlayback,
  updateWakeLock,
} from "../../bridges/training.js";
import { readRhythmTempo } from "../../core/rhythm-tempos.js";
import { isWritingSpace } from "../../shared/keyboard.js";
import { enablePinchZoom } from "../../shared/pinch-zoom.js";
import { clearCursor, showCursor } from "../../shared/playback/cursor.js";
import { isPlaying } from "../../shared/playback/player.js";
import { getRhythmTempo } from "../../shared/playback/rhythm-tempo.js";
import { findTouchedTime } from "../../shared/playback/touched-note.js";
import { fillOptions } from "./options.js";
import { createPassageChoice } from "./passages.js";
import { drawPiece, showPassage } from "./pieces.js";
import { startTraining } from "./playback.js";
import { changeTraining, training } from "./state.js";
import { render } from "./templates.js";

const PLAYING = "■";
const TIMES = [1, 2, 3, 4];
/** Part de la hauteur où la note jouée est ramenée quand elle sort de la vue. */
const READING_HEIGHT = 0.25;

/** `pieces` : `[{ tune, abc, lastAbc, speed, onSpeed }]`, voir `pieces.js`. */
export function openTrainingWindow(title, pieces) {
  stopPlayback();
  document.querySelector(".training-window")?.remove();
  const { window: element, ...refs } = render("training-window").refs;
  refs.title.textContent = title;
  document.body.append(element);
  enablePinchZoom(refs.scores);
  const isSet = pieces.length > 1;
  const drawn = pieces.map((piece, index) => drawPiece(refs.scores, piece, isSet && index + 1));
  const say = (text) => (refs.status.textContent = text);
  const colorPassage = (passage) =>
    drawn.forEach((piece, index) => {
      piece.showEnding(false);
      showPassage(piece, passage?.piece === index ? passage : null);
    });
  const passages = createPassageChoice(refs.passages, drawn, {
    say,
    onStart: colorPassage,
    onChoose(passage) {
      stopPlayback();
      colorPassage(passage);
      refs.timesLine.hidden = Boolean(passage);
    },
  });

  const start = (from = null) =>
    togglePlayback(refs.play, PLAYING, () =>
      startTraining(pieces, { passage: passages.passage, from, say, onMove: follow }),
    );
  function restart() {
    if (isPlaying()) stopPlayback();
  }
  function follow(move) {
    if (!move) {
      clearCursor();
      return;
    }
    drawn[move.piece].showEnding(Boolean(move.isLast));
    const { visual } = drawn[move.piece];
    if (visual) showCursor(visual, move.time);
    keepInView(refs);
  }

  refs.scores.addEventListener("click", (event) => {
    const paper = event.target.closest(".training-paper");
    const piece = drawn.findIndex((candidate) => candidate.paper === paper);
    if (piece < 0 || !drawn[piece].visual) return;
    const time = findTouchedTime(paper, drawn[piece].visual, event);
    if (time < 0 || passages.touch(piece, time) || passages.passage) return;
    stopPlayback();
    start({ piece, time });
  });
  refs.play.addEventListener("click", () => start());
  refs.close.addEventListener("click", close);
  fillSpeed(refs, pieces);
  fillTimes(refs, { isSet, isDanced: Boolean(pieces[0].turns), onChange: restart });
  fillOptions(refs.options, pieces, restart);
  refs.more.addEventListener("click", () => {
    refs.options.hidden = !refs.options.hidden;
    refs.more.classList.toggle("on", !refs.options.hidden);
    refs.more.setAttribute("aria-expanded", String(!refs.options.hidden));
  });
  document.addEventListener("keydown", readKey, true);
  updateWakeLock();

  function close() {
    stopPlayback();
    stopFollowing();
    document.removeEventListener("keydown", readKey, true);
    element.remove();
  }
  function readKey(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === " " && !isWritingSpace(event)) {
      event.preventDefault();
      start();
    }
  }
}

/** Vitesse en pour cent, et tempo obtenu s'il n'y a qu'un rythme. */
function fillSpeed({ speed, speedValue, tempoValue }, pieces) {
  const rhythms = pieces.map(({ abc }) => readRhythmTempo(abc));
  const [{ family, beat }] = rhythms;
  // Au céilí, le tempo est écrit au-dessus de chaque figure.
  const isSingle = !pieces[0].turns && rhythms.every((rhythm) => rhythm.family === family);
  const show = () => {
    speedValue.textContent = `${training.speed} %`;
    const tempo = Math.round((getRhythmTempo(family) * training.speed) / 100);
    tempoValue.textContent = isSingle ? `${tempo} ${beat.name}` : "";
  };
  speed.value = training.speed;
  speed.addEventListener("input", () => {
    changeTraining({ speed: Number(speed.value) });
    setPlaybackSpeed(training.speed);
    show();
  });
  show();
}

/** 1 à 4 fois, et 🔁 pour recommencer sans fin ; un set de céilí a déjà ses tours. */
function fillTimes({ times, timesLabel }, { isSet, isDanced, onChange }) {
  timesLabel.textContent = isSet ? "Chaque morceau" : "Combien de fois";
  if (isDanced) timesLabel.textContent = "Comme au céilí";
  const buttons = (isDanced ? [] : TIMES).map((count) => {
    const button = createChoice(`${count} ×`, () => changeTraining({ times: count }));
    button.dataset.times = count;
    return button;
  });
  const loop = createChoice("🔁", () => changeTraining({ isLooping: !training.isLooping }));
  loop.title = "Recommencer sans fin";
  loop.setAttribute("aria-label", "Recommencer sans fin");
  times.append(...buttons, loop);
  show();

  function createChoice(label, choose) {
    const button = document.createElement("button");
    button.textContent = label;
    button.addEventListener("click", () => {
      choose();
      show();
      onChange();
    });
    return button;
  }
  function show() {
    for (const button of buttons) {
      setChosen(button, Number(button.dataset.times) === training.times);
    }
    setChosen(loop, training.isLooping);
  }
}
function setChosen(button, isChosen) {
  button.classList.toggle("on", isChosen);
  button.setAttribute("aria-pressed", String(isChosen));
}

/** Fait défiler la partition quand la note jouée approche du bas, ou sort de la vue. */
function keepInView({ scores, dock }) {
  const played = scores.querySelector(".hl");
  if (!played) return;
  const { top, bottom } = played.getBoundingClientRect();
  const view = scores.getBoundingClientRect();
  const limit = Math.min(view.bottom, dock.getBoundingClientRect().top);
  if (top > view.top && bottom < limit - (bottom - top)) return;
  if (scores.dataset.isMoving) return;
  scores.dataset.isMoving = "1";
  setTimeout(() => delete scores.dataset.isMoving, 600);
  const target = scores.scrollTop + top - view.top - (limit - view.top) * READING_HEIGHT;
  scores.scrollTo({ top: target, behavior: "smooth" });
}
