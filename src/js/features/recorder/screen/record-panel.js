/** Haut de l'onglet : bouton rouge, décompte, durée et niveau pendant l'enregistrement. */
import { updateCssVariables } from "../../../shared/dom.js";
import { describeMicrophoneError, getMicrophoneLevel } from "../../../shared/legacy-audio.js";
import { confirmAction, notify, toast, translate } from "../../../shared/legacy.js";
import {
  cancelRecording,
  getElapsedSeconds,
  isRecording,
  startRecording,
  stopRecording,
} from "../capture/capture.js";
import {
  cancelCountdown,
  getCountdownLength,
  getRemainingSeconds,
  setCountdownLength,
  startCountdown,
} from "../capture/countdown.js";
import { formatDuration } from "../format.js";
import { AUDIO_FILE_TYPES, importAudioFile } from "../import-file.js";
import { isAutomaticScanOn } from "../recognition/scan-store.js";
import { scanRecording } from "../recognition/scan.js";
import { selectRecording } from "./selection.js";
import { render } from "./templates.js";

const LEVEL_SCALE = 6;
/** Un essai plus long n'est pas jeté sans confirmation. */
const PRECIOUS_SECONDS = 20;
const SHORTEST_SESSION_SECONDS = 25;
const SCAN_DELAY_MS = 300;

let isBusy = false;

/** `redraw` : redessine tout l'onglet, s'il est encore affiché. */
export function fillRecordPanel(panel, redraw) {
  panel.classList.toggle("on", isRecording());
  if (isRecording()) panel.replaceChildren(createRecordingView(redraw));
  else if (getRemainingSeconds()) panel.replaceChildren(createCountdownView(redraw));
  else panel.replaceChildren(createReadyView(redraw));
}

function createReadyView(redraw) {
  const { content, refs } = render("ready");
  const { start, countdown, file, message } = refs;
  countdown.value = String(getCountdownLength());
  countdown.addEventListener("change", () => setCountdownLength(countdown.value));
  start.addEventListener("click", () => {
    const seconds = getCountdownLength();
    if (seconds)
      startCountdown(
        seconds,
        () => showCountdown(redraw),
        () => record(redraw),
      );
    else record(redraw, message);
  });
  file.accept = AUDIO_FILE_TYPES;
  file.addEventListener("change", async () => {
    const [chosen] = file.files;
    file.value = "";
    if (!chosen) return;
    message.textContent = translate("Lecture du fichier…");
    const recording = await importAudioFile(chosen);
    if (recording) selectRecording(recording.id);
    redraw();
  });
  return content;
}

/** Commence à enregistrer ; un refus du micro est expliqué sous le bouton. */
async function record(redraw, message) {
  if (isBusy || isRecording()) return;
  isBusy = true;
  try {
    await startRecording();
    redraw();
  } catch (error) {
    const explanation = describeMicrophoneError(error);
    if (message) message.textContent = explanation;
    else {
      redraw();
      notify(explanation);
    }
  } finally {
    isBusy = false;
  }
}

/** Change le chiffre affiché ; dessine le décompte s'il n'est pas encore à l'écran. */
function showCountdown(redraw) {
  const shown = document.querySelector(".record-button.counting b");
  if (shown) shown.textContent = getRemainingSeconds();
  else redraw();
}

function createCountdownView(redraw) {
  const { content, refs } = render("countdown");
  refs.seconds.textContent = getRemainingSeconds();
  refs.cancel.addEventListener("click", () => {
    cancelCountdown();
    redraw();
  });
  return content;
}

function createRecordingView(redraw) {
  const { content, refs } = render("recording");
  refs.stop.addEventListener("click", () => stop(redraw));
  refs.cancel.addEventListener("click", () => cancel(redraw));
  const update = () => {
    refs.time.textContent = formatDuration(getElapsedSeconds());
    const level = Math.min(1, getMicrophoneLevel() * LEVEL_SCALE);
    updateCssVariables(refs.level, { "--level": `${level * 100}%` });
  };
  const step = () => {
    if (!refs.time.isConnected || !isRecording()) return;
    update();
    requestAnimationFrame(step);
  };
  update();
  requestAnimationFrame(step);
  return content;
}

async function stop(redraw) {
  try {
    const recording = await stopRecording();
    if (recording) announce(recording);
  } catch (error) {
    console.error("Enregistrement perdu", error);
    notify("Impossible de garder l’enregistrement (mémoire pleine ?).");
  }
  redraw();
}

function announce({ id, name, dur }) {
  const isSession = dur >= SHORTEST_SESSION_SECONDS && isAutomaticScanOn();
  const next = isSession ? " · reconnaissance des morceaux en cours" : "";
  toast("⏺ Enregistrement sauvé", `${name} · ${formatDuration(dur)}${next}`);
  if (isSession) setTimeout(() => scanRecording(id), SCAN_DELAY_MS);
}

async function cancel(redraw) {
  const seconds = getElapsedSeconds();
  const question =
    `Annuler cet enregistrement de ${formatDuration(seconds)} ? ` + "Il ne sera pas gardé.";
  if (seconds > PRECIOUS_SECONDS && !(await confirmAction(question))) return;
  cancelRecording();
  toast("✕ Enregistrement annulé", "Rien n’a été gardé");
  redraw();
}
