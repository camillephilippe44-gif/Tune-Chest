/** Écran Reconnaître : on joue ou on importe un son, l'appli cherche le morceau. */
import { addOptions, selectValue, updateCssVariables } from "../../shared/dom.js";
import { describeMicrophoneError } from "../../shared/legacy-audio.js";
import { listBlankRhythms, closeSearchPreview } from "../../shared/legacy-search.js";
import { showScreen, stopPlayback } from "../../shared/legacy.js";
import { processFile, processRecording } from "./process.js";
import {
  cancelRecording,
  isPreparing,
  isRecording,
  record,
  stopRecording,
} from "./recording/recorder.js";
import { createResults } from "./results.js";
import {
  hasCountdown,
  isInSession,
  recognition,
  setCountdown,
  setInSession,
  stopTranscription,
} from "./state.js";
import { render } from "./templates.js";

const RECORD = "⏺ Enregistrer";
const CANCEL = "✕ Annuler";
const STOP = "⏹ Arrêter";
const ADVICE_ALONE =
  "Joue au moins 10 secondes, pas trop vite. " +
  "Idéal : la 1ʳᵉ partie une fois, puis la 2ᵉ une fois.";
const ADVICE_SESSION = "Enregistre 20 à 40 secondes, téléphone tourné vers les mélodistes.";
const KEYS = [
  ...["D maj", "G maj", "A maj", "C maj", "F maj", "Bb maj", "E maj"],
  ...["E min", "A min", "B min", "D min", "G min"],
  ...["E dor", "A dor", "D dor", "G dor"],
  ...["A mix", "D mix", "G mix"],
];
const LEVEL_SCALE = 6;

/** Éléments de l'écran affiché : un enregistrement en cours continue si on change d'onglet. */
let refs = null;
/** Les aperçus ouverts dans les résultats ne concernent pas l'onglet Ajouter. */
let hasOwnPreview = false;

export function showRecognitionScreen() {
  hasOwnPreview = true;
  closeSearchPreview();
  const { content, refs: newRefs } = render("screen");
  refs = newRefs;
  if (!recognition.isTranscribing) refs.transcribing.remove();
  refs.leaveTranscription.addEventListener("click", () => {
    stopTranscription();
    showRecognitionScreen();
  });
  fillMode();
  fillChoices();
  fillRecorder();
  showScreen(content);
  if (recognition.analysis) showResults();
}

/** Rend `true` une seule fois après chaque passage sur cet écran. */
export function takeOwnPreview() {
  const hadPreview = hasOwnPreview;
  hasOwnPreview = false;
  return hadPreview;
}

function fillMode() {
  const isSession = isInSession();
  refs.alone.classList.toggle("on", !isSession);
  refs.session.classList.toggle("on", isSession);
  refs.advice.textContent = isSession ? ADVICE_SESSION : ADVICE_ALONE;
  const choose = (isChosenSession) => {
    setInSession(isChosenSession);
    showRecognitionScreen();
  };
  refs.alone.addEventListener("click", () => choose(false));
  refs.session.addEventListener("click", () => choose(true));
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

async function startRecording() {
  stopPlayback();
  recognition.analysis = null;
  refs.results.replaceChildren();
  let samples = null;
  let wasStarted = false;
  try {
    const options = { hasCountdown: hasCountdown() };
    samples = await record(
      {
        onReady: showButtons,
        onCount: showCount,
        onStart() {
          wasStarted = true;
          showButtons();
          say("Enregistrement… joue au moins 10 secondes (arrêt auto après 3 s de silence).");
        },
        onLevel: showLevel,
      },
      options,
    );
  } catch (error) {
    showButtons();
    say(describeMicrophoneError(error));
    return;
  }
  showButtons();
  if (samples) processRecording(samples, display);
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
