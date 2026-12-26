/** Lecture de l'entraînement : en boucle de plus en plus vite, ou phrase par phrase. */
import { followPlayback, getPlayableAbc, playLoops, setPlaybackSpeed } from "../../bridges/tune.js";
import { createCallAndResponse, splitParts } from "./abc-parts.js";
import { CALL_AND_RESPONSE, training, WHOLE_TUNE } from "./state.js";
import { planTempo } from "./tempo-plan.js";

/** `say` écrit où l'on en est. */
export function startTraining(tune, say) {
  const abc = getChosenPart(getPlayableAbc(tune));
  if (training.mode === CALL_AND_RESPONSE) playPhrases(abc, say);
  else playFaster(abc, say);
}

const getChosenPart = (abc) =>
  splitParts(abc).find(({ name }) => name === training.part)?.abc || abc;

function playPhrases(abc, say) {
  const bars = Math.max(1, training.ph || 2);
  const repeats = Math.max(1, training.rp || 1);
  const speed = training.t0 || 100;
  playLoops(createCallAndResponse(abc, bars, repeats), 1, { speed });
  followPlayback({ onStop: () => say("") });
  say(`${speed} %`);
}

function playFaster(abc, say) {
  const { loops, getPercent } = planTempo(training);
  const startLoop = (loop) => {
    const percent = getPercent(loop);
    setPlaybackSpeed(percent);
    say(`Tour ${loop + 1} · ${percent} %`);
  };
  playLoops(abc, loops, { hasCursor: training.part === WHOLE_TUNE });
  startLoop(0);
  followPlayback({ onLoop: startLoop, onStop: () => say("") });
}
