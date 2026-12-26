/** Toucher une note d'une partition entière lance la lecture à partir d'elle. */
import { playAs } from "../../shared/playback/play-button.js";
import { followPlayback, play, stopPlayback } from "../../shared/playback/player.js";
import { findTouchedTime } from "../../shared/playback/touched-note.js";
import { ensureTiming } from "../../shared/score-view/abcjs-timing.js";
import { getDrawnScore } from "../../shared/score-view/drawn-scores.js";

const PLAY_SYMBOL = /^(▶|■|👂)/;
const TUNE_FRAMES = "[data-ri], [data-tr], .viewer-tune, [data-vi], [data-vk], [data-tv], .card";
const FULL_SCORE_BUTTON = '.full-score [data-ref="play"]';

/** Rend `true` si une note a été touchée. */
export function playTouchedNote(event) {
  const element = event.target.closest(".clkp");
  const drawn = element && getDrawnScore(element);
  if (!drawn || event.target.closest("button, .abctv")) return false;
  const { visual, abc, playedAbc = abc, playFrom } = drawn;
  ensureTiming(visual);
  const start = findTouchedTime(element, visual, event);
  if (start < 0) return false;
  stopPlayback();
  followPlayback(null);
  playAs(findPlayButton(element), () => {
    if (playFrom) playFrom(start);
    else play({ scores: [playedAbc], visual, start });
  });
  return true;
}

/** Bouton ▶ de cette partition : juste après, juste avant, ou dans la même carte. */
function findPlayButton(element) {
  if (element.classList.contains("full-score-paper")) {
    return document.querySelector(FULL_SCORE_BUTTON);
  }
  const { nextElementSibling: next } = element;
  const places = [
    next?.matches(".score-legend") ? next.nextElementSibling : next,
    element.previousElementSibling,
    element.closest(TUNE_FRAMES),
  ];
  return places
    .flatMap((place) => (place ? [...place.querySelectorAll("button")] : []))
    .find((button) => PLAY_SYMBOL.test(button.textContent.trim()) && !button.dataset.ci);
}
