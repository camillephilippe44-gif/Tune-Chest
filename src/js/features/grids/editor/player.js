/** Écoute de la grille dans l'éditeur, à partir de la mesure choisie. */
import { getTempo, notify, setTempo, stopPlayback } from "../../../shared/legacy.js";
import {
  createCountInButton,
  createMelodyButton,
  followTime,
  isLooping,
  playWithChords,
  setLooping,
} from "../../../shared/legacy-grids.js";
import { listChordEvents } from "../playback/chord-events.js";
import { findBarStart } from "../playback/played-bar.js";
import { measureScore } from "../score/measure-score.js";

export function mountPlayer(refs, editor) {
  const { tune, grid, selection } = editor;
  const score = tune.abc ? measureScore(tune.abc) : null;
  let follow = null;
  const isPlaying = () => refs.play.dataset.pl === "1";

  refs.soundButtons.replaceWith(createCountInButton(), createMelodyButton());
  refs.tempoValue.textContent = getTempo();
  refs.tempo.value = getTempo();
  refs.tempo.addEventListener("input", () => setTempo(refs.tempo.value));
  refs.play.addEventListener("click", toggle);
  refs.restart.addEventListener("click", () => start());
  const showLoop = () => refs.loop.classList.toggle("p", isLooping());
  showLoop();
  refs.loop.addEventListener("click", () => {
    setLooping(!isLooping());
    showLoop();
    if (isPlaying()) start();
  });
  return {
    toggle,
    showLabel,
    /** `onTime(time, score)` est appelée pendant la lecture. */
    followWith(onTime) {
      follow = onTime;
    },
  };

  function toggle() {
    if (isPlaying()) stopPlayback();
    else start(score ? findBarStart(grid, score, selection.current) : 0);
  }

  function start(time = 0) {
    if (!tune.abc) {
      notify("Pas de partition à lire.");
      return;
    }
    if (!score) {
      notify("Lecture impossible.");
      return;
    }
    stopPlayback();
    setTempo(refs.tempo.value);
    editor.isFollowing = true;
    followTime((position) => follow?.(position, score));
    playWithChords(tune.abc, listChordEvents(grid, score), time);
    refs.play.textContent = "■ Stop";
    refs.play.dataset.pl = "1";
  }

  /** Le bouton dit où la lecture commencera ; stopPlayback() lui rend son texte `data-l`. */
  function showLabel() {
    const { current } = selection;
    const label = current > 0 ? `▶ Écouter · m.${current + 1}` : "▶ Écouter";
    refs.play.dataset.l = label;
    if (!isPlaying()) refs.play.textContent = label;
  }
}
