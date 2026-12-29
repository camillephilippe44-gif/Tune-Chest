/** Tempo tapé avant d'écrire une partition : le décompte va à cette vitesse. */
import {
  addTap,
  clampTempo,
  describeTaps,
  faster,
  getTappedTempo,
  slower,
} from "../../shared/music/tapped-tempo.js";
import { recognition } from "./state.js";

const WITHOUT_TEMPO =
  "Tape 4 fois la vitesse à laquelle tu vas jouer : la partition sera plus juste.";
const WITH_TEMPO = "Touche ⏺ : l’appli compte 1, 2, 3, 4 à cette vitesse, puis tu joues.";

export function mountTempoChoice(refs) {
  let taps = [];
  const change = (tempo) => {
    recognition.tempo = tempo && clampTempo(tempo);
    draw();
  };
  function draw() {
    const { tempo } = recognition;
    const progress = taps.length ? ` ${describeTaps(taps)}` : "";
    refs.tap.textContent = `👆 Taper le tempo${progress}`;
    refs.tempo.textContent = tempo || "";
    refs.tempoValue.hidden = !tempo;
    refs.tempoHelp.textContent = tempo ? WITH_TEMPO : WITHOUT_TEMPO;
    // Avec un tempo, on compte toujours.
    refs.countdownChoice.hidden = Boolean(tempo);
  }
  // Dès que le doigt touche : l'instant est plus juste qu'au relâchement.
  const tap = () => {
    taps = addTap(taps, performance.now());
    change(getTappedTempo(taps) || recognition.tempo);
  };
  refs.tap.addEventListener("pointerdown", tap);
  refs.tap.addEventListener("click", (event) => {
    // Clavier et lecteur d'écran : un clic sans doigt.
    if (event.detail === 0) tap();
  });
  refs.slower.addEventListener("click", () => change(slower(recognition.tempo)));
  refs.faster.addEventListener("click", () => change(faster(recognition.tempo)));
  refs.clearTempo.addEventListener("click", () => {
    taps = [];
    change(null);
  });
  draw();
}
