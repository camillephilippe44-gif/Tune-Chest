/** Lecture de l'entraînement : en boucle de plus en plus vite, ou phrase par phrase. */
import { setTempo } from "../../shared/legacy.js";
import { followPlayback, getPlayableAbc, playLoops } from "../../shared/legacy-tune.js";
import { createCallAndResponse, splitParts } from "./abc-parts.js";
import { CALL_AND_RESPONSE, training, WHOLE_TUNE } from "./state.js";
import { planTempo } from "./tempo-plan.js";

/** `tempo` : celui choisi pour le morceau ; il est rendu à la fin. `say` écrit où l'on en est. */
export function startTraining(tune, tempo, say) {
  const abc = getChosenPart(getPlayableAbc(tune));
  const finish = () => {
    setTempo(tempo);
    say("");
  };
  if (training.mode === CALL_AND_RESPONSE) playPhrases(abc, tempo, { say, finish });
  else playFaster(abc, tempo, { say, finish });
}

const getChosenPart = (abc) =>
  splitParts(abc).find(({ name }) => name === training.part)?.abc || abc;

function playPhrases(abc, tempo, { say, finish }) {
  const bars = Math.max(1, training.ph || 2);
  const repeats = Math.max(1, training.rp || 1);
  const beats = Math.round((tempo * (training.t0 || 100)) / 100);
  playLoops(createCallAndResponse(abc, bars, repeats), 1);
  setTempo(beats);
  followPlayback({ onStop: finish });
  say(`♩ ${beats}`);
}

function playFaster(abc, tempo, { say, finish }) {
  const { loops, getPercent } = planTempo(training);
  const startLoop = (loop) => {
    const percent = getPercent(loop);
    const beats = Math.round((tempo * percent) / 100);
    setTempo(beats);
    say(`Tour ${loop + 1} · ♩ ${beats} (${percent} %)`);
  };
  playLoops(abc, loops, { hasCursor: training.part === WHOLE_TUNE });
  startLoop(0);
  followPlayback({ onLoop: startLoop, onStop: finish });
}
