/** Partition du morceau ouvert, avec ses boutons de lecture. */
import { getScreenRoot, saveData, stopPlayback, toast } from "../../shared/legacy.js";
import {
  applyTempo,
  createTrainingPanel,
  fillTuneTraces,
  findTouchedTime,
  forgetOpenScore,
  getBeatsPerMinute,
  getCountInButton,
  getTablatureLegend,
  hasAccompaniment,
  hasGrid,
  isTraining,
  openFullScore,
  playFromTime,
  playOpenTune,
  renderOpenScore,
  togglePlayback,
  toggleTraining,
} from "../../shared/legacy-tune.js";
import { redrawList } from "./redraw.js";
import { render } from "./templates.js";

const PLAYING = "■ Stop";
const TRACES_DELAY = 30;

export function createScorePanel(tune) {
  const { content, refs } = render("score-panel");
  refs.play.addEventListener("click", () =>
    togglePlayback(refs.play, PLAYING, () => {
      applyTempo(refs.tempoSlider.value);
      playOpenTune(tune);
    }),
  );
  refs.fullScreen.addEventListener("click", () => openFullScore(String(tune.id)));
  refs.fullScreen.after(getCountInButton());
  fillChordButtons(refs, tune);
  fillTempo(refs, tune);
  refs.training.classList.toggle("p", isTraining(tune));
  refs.training.addEventListener("click", () => {
    stopPlayback();
    toggleTraining(tune);
    redrawList();
  });
  if (isTraining(tune)) refs.player.after(createTrainingPanel(tune));
  refs.setTraces.dataset.tsx = tune.id;
  refs.recordings.dataset.trx = tune.id;
  refs.score.dataset.openScore = "";
  return content;
}

/** L'entraînement (js/legacy/02-reconnaissance.js) lit le tempo par son identifiant. */
function fillTempo({ tempo, tempoSlider }, tune) {
  tempo.textContent = getBeatsPerMinute();
  tempoSlider.id = `bpm${tune.id}`;
  tempoSlider.value = getBeatsPerMinute();
  tempoSlider.addEventListener("input", () => applyTempo(tempoSlider.value));
}

function fillChordButtons({ accompaniment, chords }, tune) {
  if (!hasAccompaniment(tune)) {
    accompaniment.remove();
    chords.remove();
    return;
  }
  accompaniment.textContent = tune.accOff ? "🎸🔇" : "🎸🔊";
  accompaniment.title = describeAccompaniment(tune);
  accompaniment.classList.add(tune.accOff ? "is-off" : "is-on");
  accompaniment.addEventListener("click", () => toggleAccompaniment(tune));

  chords.textContent = tune.chHide ? "🎸🙈" : "🎸👁";
  chords.title = tune.chHide
    ? "Accords masqués sur la partition : touche pour les afficher"
    : "Accords affichés sur la partition : touche pour les masquer";
  chords.classList.add(tune.chHide ? "is-off" : "is-on");
  chords.addEventListener("click", () => {
    toggleOption(tune, "chHide");
    stopPlayback();
    redrawList();
  });
}

function describeAccompaniment(tune) {
  if (tune.accOff) return "Accompagnement coupé : touche pour l’entendre";
  if (hasGrid(tune)) return "Accompagnement joué d’après ta grille : touche pour le couper";
  return "Accompagnement des accords : touche pour le couper";
}

/** Si le morceau était en train de jouer, il reprend avec le nouveau réglage. */
function toggleAccompaniment(tune) {
  const wasPlaying = Boolean(findPlayButton()?.dataset.pl);
  toggleOption(tune, "accOff");
  toast(tune.accOff ? "🎸🔇 Accompagnement coupé" : "🎸🔊 Accompagnement activé", tune.title);
  stopPlayback();
  redrawList();
  if (wasPlaying) findPlayButton()?.click();
}

const findPlayButton = () => getScreenRoot().querySelector('#list [data-a="play"]');

function toggleOption(tune, name) {
  if (tune[name]) delete tune[name];
  else tune[name] = true;
  saveData();
}

/** Dessine la partition ; à appeler une fois la carte dans la page. */
export function drawOpenScore(tune, card) {
  setTimeout(() => fillTuneTraces(String(tune.id)), TRACES_DELAY);
  const score = card.querySelector("[data-open-score]");
  if (!score) {
    forgetOpenScore();
    return;
  }
  const visual = renderOpenScore(score, tune);
  score.after(getTablatureLegend());
  score.addEventListener("click", (event) => {
    const time = findTouchedTime(score, visual, event);
    if (time < 0) return;
    event.stopPropagation();
    applyTempo(card.querySelector(`[id="bpm${tune.id}"]`).value);
    stopPlayback();
    playFromTime(tune, visual, time);
    const play = card.querySelector('[data-a="play"]');
    play.textContent = PLAYING;
    play.dataset.pl = "1";
  });
}

export function createMissingScore(tune) {
  const { content, refs } = render("no-score");
  refs.search.href = `https://thesession.org/tunes/search?q=${encodeURIComponent(tune.title)}`;
  return content;
}
