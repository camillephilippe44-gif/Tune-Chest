/** Gestes de la lecture, communs à toute l'appli : boutons ▶, 🥁, 🎻, et notes touchées. */
import { changeCountIn, toggleMelody } from "../../shared/playback/buttons.js";
import {
  isAutomatic,
  isPlayingButton,
  rememberTouchedButton,
} from "../../shared/playback/play-button.js";
import { stopPlayback } from "../../shared/playback/player.js";
import { listenToTempo } from "../../shared/playback/rhythm-tempo.js";
import { listenToDoubleTaps } from "../../shared/slider-origin.js";
import { forgetSilentAudio } from "../../shared/playback/unlock-sound.js";
import { playTouchedNote } from "./touch-to-play.js";

/** Chaque geste passe avant ceux des écrans ; rend `true` s'il s'en est occupé. */
const GESTURES = [playTouchedNote, stopFromButton, changeSetting];

document.addEventListener(
  "click",
  (event) => {
    if (!event.target.closest || !GESTURES.some((handle) => handle(event))) return;
    event.preventDefault();
    event.stopPropagation();
  },
  true,
);

listenToTempo();
listenToDoubleTaps();

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) forgetSilentAudio();
});

function stopFromButton({ target }) {
  const button = target.closest("button");
  if (button && isAutomatic(button) && isPlayingButton(button)) {
    stopPlayback();
    return true;
  }
  rememberTouchedButton(button);
  return false;
}

function changeSetting({ target }) {
  if (target.closest("[data-ci]")) changeCountIn();
  else if (target.closest(".melb")) toggleMelody();
  else return false;
  return true;
}
