/** Onglet Blind test : un morceau est joué, on le devine, puis on compte les points. */
import { addOptions, selectValue } from "../../shared/dom.js";
import {
  displayTitle,
  getTempo,
  getTunes,
  isPlaying,
  notify,
  playTunes,
  renderScore,
  setTempo,
  stopPlayback,
} from "../../bridges/common.js";
import { pickMysteryTune } from "./draw.js";
import { render } from "./templates.js";

const PLAY_LABEL = "▶ Relancer";
const STOP_LABEL = "■ Stop";

// Gardés tant que l'appli est ouverte, même si l'on change d'écran.
const state = {
  rhythm: "",
  tune: null,
  revealed: false,
  answered: false,
  correctCount: 0,
  answerCount: 0,
};

export function mountBlindTest({ blindRhythm, blindStart, blindRound }, rhythms) {
  addOptions(
    blindRhythm,
    rhythms.map((rhythm) => ({ value: rhythm, label: rhythm })),
  );
  selectValue(blindRhythm, state.rhythm);

  const refresh = () => showRound(blindRound);
  const startRound = () => {
    state.rhythm = blindRhythm.value;
    playMysteryTune(blindRound, refresh);
  };
  const actions = createActions(refresh, startRound);

  blindStart.addEventListener("click", startRound);
  blindRound.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) actions[button.dataset.action]?.(button);
  });
  blindRound.addEventListener("input", (event) => {
    if (event.target.type === "range") setTempo(event.target.value);
  });
  refresh();
}

function playMysteryTune(blindRound, refresh) {
  const tune = pickMysteryTune(getTunes(), state.rhythm, state.tune, Math.random);
  if (!tune) {
    notify("Aucun morceau avec partition dans ce choix.");
    return;
  }
  Object.assign(state, { tune, revealed: false, answered: false });
  stopPlayback();
  refresh();
  playTunes([tune.abc]);
  blindRound.querySelector("[data-ref=replay]").dataset.pl = "1";
}

function createActions(refresh, startRound) {
  const answer = (isCorrect) => {
    state.answerCount += 1;
    if (isCorrect) state.correctCount += 1;
    state.answered = true;
    refresh();
  };
  return {
    next: startRound,
    correct: () => answer(true),
    wrong: () => answer(false),

    /** data-pl = « en lecture », remis à zéro par js/shared/playback/ quand la lecture s'arrête. */
    replay(button) {
      if (button.dataset.pl === "1") {
        stopPlayback();
        button.textContent = PLAY_LABEL;
        return;
      }
      playTunes([state.tune.abc]);
      button.textContent = STOP_LABEL;
      button.dataset.pl = "1";
    },
    reveal() {
      state.revealed = true;
      refresh();
    },
    reset() {
      state.correctCount = 0;
      state.answerCount = 0;
      refresh();
    },
  };
}

function showRound(container) {
  container.replaceChildren();
  if (state.tune) container.append(createRound());
  if (state.answerCount) container.append(createScore());
  // La partition se dessine une fois dans la page : elle a besoin de connaître sa largeur.
  const score = container.querySelector("[data-ref=score].score");
  if (score) renderScore(score, state.tune.abc);
}

function createRound() {
  const { content, refs } = render("blind-round");
  const playing = isPlaying();
  refs.symbol.textContent = state.revealed ? "🎼" : "❓";
  refs.replay.textContent = playing ? STOP_LABEL : PLAY_LABEL;
  if (playing) refs.replay.dataset.pl = "1";
  refs.tempoValue.textContent = getTempo();
  refs.tempo.value = getTempo();
  if (state.revealed) {
    refs.reveal.remove();
    refs.answer.replaceWith(createAnswer(state.tune));
  } else {
    refs.answer.remove();
  }
  return content;
}

function createAnswer(tune) {
  const { content, refs } = render("blind-answer");
  refs.title.textContent = displayTitle(tune.title);
  refs.rhythm.textContent = tune.rhythm;
  refs.key.textContent = tune.key;
  if (tune.comp) refs.composer.textContent = `✍ ${tune.comp}`;
  else refs.composer.remove();
  if (state.answered) refs.verdict.remove();
  return content;
}

function createScore() {
  const { content, refs } = render("blind-score");
  refs.score.textContent = `Score : ${state.correctCount} / ${state.answerCount}`;
  return content;
}
