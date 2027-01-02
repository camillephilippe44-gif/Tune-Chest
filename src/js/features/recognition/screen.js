/**
 * Écrans « Reconnaître » (on joue, l'appli cherche le morceau) et « Écrire une partition » (on joue,
 * l'appli écrit) : le même enregistreur.
 */
import { toMeterPercent } from "../../shared/audio/sound-meter.js";
import { addOptions, selectValue, updateCssVariables } from "../../shared/dom.js";
import { describeMicrophoneError, idleMicrophone } from "../../bridges/audio.js";
import { listBlankRhythms } from "../../bridges/search.js";
import { showScreen, stopPlayback } from "../../bridges/common.js";
import { LONGEST_TUNE_SECONDS } from "./analysis.js";
import { processFile, processRecording } from "./process.js";
import {
  cancelRecording,
  isPreparing,
  isRecording,
  record,
  stopRecording,
} from "./recording/recorder.js";
import { mountKeyChoice } from "./key-choice.js";
import { createResults } from "./results.js";
import { hasCountdown, recognition, setCountdown, setTranscribing, UNKNOWN } from "./state.js";
import { render } from "./templates.js";
import { mountTempoChoice } from "./tempo-choice.js";
import { createTranscription } from "./transcription/card.js";
import { mountVideoLink } from "./video/video-link.js";

const RECORD = "⏺ Enregistrer";
const CANCEL = "✕ Annuler";
const STOP = "⏹ Arrêter";
const PLAY_A_LITTLE =
  "Enregistrement… joue au moins 10 secondes (arrêt auto après 3 s de silence).";
const PLAY_ALL = "Enregistrement… joue tout le morceau (arrêt auto après 3 s de silence).";
/** Volume en dessous duquel le micro n'a pas entendu la vidéo. */
const LOWEST_VIDEO_LEVEL = 0.0015;
const VIDEO_NOT_HEARD =
  "Le micro n’a pas entendu la vidéo. Monte le son, retire les écouteurs et réessaie, ou " +
  "enregistre l’écran.";

/** Éléments de l'écran affiché : un enregistrement en cours continue si on change d'onglet. */
let refs = null;
/** Reçoit le morceau choisi, quand on reconnaît un air pour le mettre ailleurs (choose.js). */
let onChoose = null;

export const showRecognitionScreen = () => showRecorder(false);
export const showTranscriptionScreen = () => showRecorder(true);

function showRecorder(isTranscribing) {
  showScreen(mountRecorder(isTranscribing));
  if (recognition.analysis) showResults();
}

/** Rend l'enregistreur, à afficher ; `choose` : voir `onChoose`. */
export function mountRecorder(isTranscribing, choose = null) {
  onChoose = choose;
  if (setTranscribing(isTranscribing)) cancelRecording();
  const { content, refs: newRefs } = render("screen");
  refs = newRefs;
  const useless = isTranscribing
    ? [refs.advice, refs.videoAdvice]
    : [refs.transcribing, refs.tempoChoice];
  for (const element of useless) element.remove();
  fillChoices();
  fillRecorder();
  if (!isTranscribing) {
    const { link, linkMessage: message, video: player } = refs;
    mountVideoLink({ link, message, player }, recordVideo);
  }
  return content;
}

function fillChoices() {
  const { countdown, rhythm } = refs;
  countdown.checked = hasCountdown();
  if (recognition.isTranscribing) mountTempoChoice(refs);
  countdown.addEventListener("change", () => setCountdown(countdown.checked));
  const toOption = (value) => ({ value, label: value });
  if (recognition.isTranscribing) askForChoices();
  addOptions(rhythm, listBlankRhythms().map(toOption));
  selectValue(rhythm, recognition.rhythm);
  rhythm.addEventListener("change", () => {
    recognition.rhythm = rhythm.value;
    writeAgain();
  });
  mountKeyChoice(refs, recognition.key, (chosen) => {
    recognition.key = chosen;
    writeAgain();
  });
}

/** Pour une partition, on demande le rythme et la tonalité avant d'écouter. */
function askForChoices() {
  const { rhythm, key } = refs;
  rhythm.options[0].textContent = "Rythme ?";
  key.options[0].textContent = "Tonalité ?";
  for (const select of [rhythm, key]) {
    addOptions(select, [{ value: UNKNOWN, label: "Je ne sais pas" }]);
  }
}
function hasChoices() {
  const { isTranscribing, rhythm, key } = recognition;
  if (!isTranscribing || (rhythm && key)) return true;
  say("Choisis d’abord le rythme et la tonalité, ou « Je ne sais pas ».");
  const missingKey = refs.otherKey.hidden ? refs.key : refs.tonic;
  (rhythm ? missingKey : refs.rhythm).focus();
  return false;
}
/** Le rythme ou la tonalité a changé : les mêmes notes s'écrivent autrement. */
function writeAgain() {
  if (recognition.isTranscribing && recognition.analysis) showResults();
}

function fillRecorder() {
  showButtons();
  refs.record.addEventListener("click", () => {
    if (isPreparing()) cancelRecording();
    else if (isRecording()) stopRecording();
    else if (!recognition.isBusy && hasChoices()) startRecording();
  });
  refs.cancel.addEventListener("click", cancelRecording);
  refs.file.addEventListener("change", async () => {
    const [file] = refs.file.files;
    if (!file || !hasChoices()) {
      refs.file.value = "";
      return;
    }
    say("Lecture du fichier…");
    recognition.beat = null;
    const bytes = await file.arrayBuffer();
    refs.file.value = "";
    processFile(bytes, 0, display);
  });
}

function showButtons() {
  refs.cancel.hidden = !isRecording();
  if (isRecording()) refs.record.textContent = STOP;
  else refs.record.textContent = isPreparing() ? CANCEL : RECORD;
}

function say(message) {
  refs.status.textContent = message;
}
const display = {
  say,
  showProgress(part) {
    refs.progress.hidden = part === null;
    refs.progress.value = part ?? 0;
  },
  showResults,
};

function showResults() {
  const create = recognition.isTranscribing ? createTranscription : createResults;
  const { content, afterShown } = create(recognition.analysis, onChoose);
  refs.results.replaceChildren(content);
  afterShown();
}

/**
 * `prepare()` ouvre le micro et attend que la vidéo joue ; `shouldStop()` dit qu'elle s'est
 * arrêtée (video/video-link.js).
 */
async function recordVideo({ prepare, shouldStop }) {
  let loudest = 0;
  refs.record.disabled = true;
  const onLevel = (level) => {
    loudest = Math.max(loudest, level);
    // Après ce passage : l'enregistreur prévoit encore le suivant.
    if (shouldStop()) setTimeout(stopRecording, 0);
  };
  const isHeard = () => loudest >= LOWEST_VIDEO_LEVEL;
  await startRecording({ prepare, onLevel, isHeard, withCountdown: false });
  refs.record.disabled = false;
  refs.status.scrollIntoView({ block: "center", behavior: "smooth" });
}

/** Les réglages ne servent qu'à l'écoute d'une vidéo : voir recordVideo. */
async function startRecording({
  prepare = async () => true,
  onLevel = () => {},
  isHeard = () => true,
  withCountdown = hasCountdown(),
} = {}) {
  stopPlayback();
  Object.assign(recognition, { analysis: null, beat: null });
  refs.results.replaceChildren();
  let samples = null;
  let wasStarted = false;
  try {
    if (!(await prepare())) {
      idleMicrophone();
      say("");
      return;
    }
    samples = await record(
      {
        onReady: showButtons,
        onCount: showCount,
        onStart(beat) {
          wasStarted = true;
          recognition.beat = beat;
          showButtons();
          say(recognition.isTranscribing ? PLAY_ALL : PLAY_A_LITTLE);
        },
        onLevel(level, seconds) {
          showLevel(level, seconds);
          onLevel(level);
        },
      },
      {
        hasCountdown: withCountdown,
        tempo: recognition.isTranscribing ? recognition.tempo : null,
        longest: recognition.isTranscribing ? LONGEST_TUNE_SECONDS : undefined,
      },
    );
  } catch (error) {
    showButtons();
    say(describeMicrophoneError(error));
    return;
  }
  showButtons();
  if (samples && !isHeard()) say(VIDEO_NOT_HEARD);
  else if (samples) processRecording(samples, display);
  else say(wasStarted ? "Enregistrement annulé." : "");
}

function showCount(number) {
  // Petit téléphone : le nombre serait sous la barre du bas.
  refs.status.scrollIntoView({ block: "center" });
  const { content, refs: countRefs } = render("count");
  countRefs.count.textContent = number;
  refs.status.replaceChildren(content);
  refs.time.textContent = "";
}

function showLevel(level, seconds) {
  updateCssVariables(refs.level, { "--level": `${toMeterPercent(level)}%` });
  refs.time.textContent = `${seconds.toFixed(0)} s`;
}

/** Reconnaît un enregistrement du dictaphone, à partir de `from` secondes. */
export function recognizePassage(bytes, from, message) {
  say(message);
  processFile(bytes, from, display);
}
