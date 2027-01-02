/** Partition du morceau ouvert, avec ses boutons de lecture. */
import { getScreenRoot, saveData, stopPlayback, toast } from "../../bridges/common.js";
import {
  areDiagramsOnTop,
  createScoreDiagrams,
  createTempoControl,
  fillTuneTraces,
  findTouchedTime,
  forgetOpenScore,
  getCountInButton,
  getTablatureLegend,
  hasAccompaniment,
  hasGrid,
  openFullScore,
  openScoreWithDiagrams,
  openTraining,
  playFromTime,
  playOpenTune,
  renderOpenScore,
  showDiagramsOnTop,
  togglePlayback,
} from "../../bridges/tune.js";
import { createInstrumentSelect, setInstrument } from "../../bridges/diagrams.js";
import { openActionSheet } from "../../bridges/sets.js";
import { createSessionCredit } from "../../shared/session-credit/session-credit.js";
import { redrawList } from "./redraw.js";
import { isForeign } from "./source.js";
import { render } from "./templates.js";

const PLAYING = "■ Stop";
/** `tune.src` d'un morceau venu de The Session. */
const THE_SESSION = "thesession.org";
const TRACES_DELAY = 30;

export function createScorePanel(tune) {
  const { content, refs } = render("score-panel");
  refs.play.addEventListener("click", () =>
    togglePlayback(refs.play, PLAYING, () => playOpenTune(tune)),
  );
  refs.fullScreen.addEventListener("click", () => openFullScore(String(tune.id)));
  refs.fullScreen.after(getCountInButton());
  fillChordButtons(refs, tune);
  refs.tempo.replaceWith(createTempoControl(tune.abc));
  refs.training.addEventListener("click", () => openTraining(tune));
  refs.setTraces.dataset.tsx = tune.id;
  refs.recordings.dataset.trx = tune.id;
  refs.score.dataset.openScore = "";
  fillDiagrams(refs.diagrams, tune);
  if (tune.src === THE_SESSION) content.append(createSessionCredit(tune.tsid));
  return content;
}

function fillChordButtons({ accompaniment, chords }, tune) {
  // Ces réglages se gardent dans le morceau : pas dans celui d'un autre.
  if (!hasAccompaniment(tune) || isForeign(tune)) {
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
    ? "Accords masqués sur la partition"
    : "Accords et diagrammes affichés sur la partition";
  chords.classList.add(tune.chHide ? "is-off" : "is-on");
  chords.addEventListener("click", () => chooseChordDisplay(tune));
}

/** Ce que la partition montre des accords : leur nom, et leurs diagrammes. */
function chooseChordDisplay(tune) {
  const redraw = () => {
    stopPlayback();
    redrawList();
  };
  const showChords = () => {
    if (tune.chHide) toggleOption(tune, "chHide");
  };
  const hasDiagrams = !tune.chHide && areDiagramsOnTop();
  openActionSheet("Accords sur la partition", [
    {
      label: tune.chHide ? "🎸 Afficher les accords" : "🎸 Masquer les accords",
      action() {
        toggleOption(tune, "chHide");
        redraw();
      },
    },
    {
      label: hasDiagrams ? "▦ Retirer les diagrammes" : "▦ Diagrammes en haut",
      detail: hasDiagrams ? "" : "Tous les accords du morceau, au-dessus de la partition.",
      action() {
        showChords();
        showDiagramsOnTop(!hasDiagrams);
        redraw();
      },
    },
    {
      label: "▦ Diagrammes sur chaque accord",
      detail: "Partition en plein écran ; ⚙ pour changer.",
      action() {
        showChords();
        openScoreWithDiagrams(String(tune.id));
      },
    },
  ]);
}

function fillDiagrams(container, tune) {
  const diagrams = areDiagramsOnTop() ? createScoreDiagrams(tune) : [];
  if (!diagrams.length) {
    container.remove();
    return;
  }
  const instrument = createInstrumentSelect();
  instrument.addEventListener("change", (event) => {
    event.stopPropagation();
    setInstrument(instrument.value);
    redrawList();
  });
  container.append(instrument, ...diagrams);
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
