/** Écran Reconnaître : on joue ou on importe un son, l'appli cherche le morceau. */
import { addOptions, selectValue, updateCssVariables } from "../../shared/dom.js";
import { describeMicrophoneError, idleMicrophone } from "../../bridges/audio.js";
import { listBlankRhythms } from "../../bridges/search.js";
import { showScreen, stopPlayback } from "../../bridges/common.js";
import { processFile, processRecording } from "./process.js";
import {
  cancelRecording,
  isPreparing,
  isRecording,
  record,
  stopRecording,
} from "./recording/recorder.js";
import { createResults } from "./results.js";
import { hasCountdown, recognition, setCountdown, stopTranscription } from "./state.js";
import { render } from "./templates.js";
import { mountVideoLink } from "./video/video-link.js";

const RECORD = "⏺ Enregistrer";
const CANCEL = "✕ Annuler";
const STOP = "⏹ Arrêter";
const KEYS = [
  ...["D maj", "G maj", "A maj", "C maj", "F maj", "Bb maj", "E maj"],
  ...["E min", "A min", "B min", "D min", "G min"],
  ...["E dor", "A dor", "D dor", "G dor"],
  ...["A mix", "D mix", "G mix"],
];
const LEVEL_SCALE = 6;
/** Volume en dessous duquel le micro n'a pas entendu la vidéo. */
const LOWEST_VIDEO_LEVEL = 0.004;
const VIDEO_NOT_HEARD =
  "Le micro n’a pas entendu la vidéo. Monte le son, retire les écouteurs et réessaie, ou " +
  "enregistre l’écran.";

/** Éléments de l'écran affiché : un enregistrement en cours continue si on change d'onglet. */
let refs = null;

export function showRecognitionScreen() {
  const { content, refs: newRefs } = render("screen");
  refs = newRefs;
  if (!recognition.isTranscribing) refs.transcribing.remove();
  refs.leaveTranscription.addEventListener("click", () => {
    stopTranscription();
    showRecognitionScreen();
  });
  fillChoices();
  fillRecorder();
  const { link, linkMessage: message, video: player } = refs;
  mountVideoLink({ link, message, player }, recordVideo);
  showScreen(content);
  if (recognition.analysis) showResults();
}

function fillChoices() {
  const { countdown, rhythm, key } = refs;
  countdown.checked = hasCountdown();
  countdown.addEventListener("change", () => setCountdown(countdown.checked));
  const toOption = (value) => ({ value, label: value });
  addOptions(rhythm, listBlankRhythms().map(toOption));
  addOptions(key, KEYS.map(toOption));
  selectValue(rhythm, recognition.rhythm);
  selectValue(key, recognition.key);
  rhythm.addEventListener("change", () => {
    recognition.rhythm = rhythm.value;
  });
  key.addEventListener("change", () => {
    recognition.key = key.value;
  });
}

function fillRecorder() {
  showButtons();
  refs.record.addEventListener("click", () => {
    if (isPreparing()) cancelRecording();
    else if (isRecording()) stopRecording();
    else if (!recognition.isBusy) startRecording();
  });
  refs.cancel.addEventListener("click", cancelRecording);
  refs.file.addEventListener("change", async () => {
    const [file] = refs.file.files;
    if (!file) return;
    say("Lecture du fichier…");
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
  const { content, afterShown } = createResults(recognition.analysis);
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
  recognition.analysis = null;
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
        onStart() {
          wasStarted = true;
          showButtons();
          say("Enregistrement… joue au moins 10 secondes (arrêt auto après 3 s de silence).");
        },
        onLevel(level, seconds) {
          showLevel(level, seconds);
          onLevel(level);
        },
      },
      { hasCountdown: withCountdown },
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
  const { content, refs: countRefs } = render("count");
  countRefs.count.textContent = number;
  refs.status.replaceChildren(content);
  refs.time.textContent = "";
}

function showLevel(level, seconds) {
  const percent = Math.min(1, level * LEVEL_SCALE) * 100;
  updateCssVariables(refs.level, { "--level": `${percent}%` });
  refs.time.textContent = `${seconds.toFixed(0)} s`;
}

/** Reconnaît un enregistrement du dictaphone, à partir de `from` secondes. */
export function recognizePassage(bytes, from, message) {
  say(message);
  processFile(bytes, from, display);
}
