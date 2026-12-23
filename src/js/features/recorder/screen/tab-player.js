/** Lecteur en haut de l'onglet : le son est chargé en mémoire dès l'ouverture. */
import { recognizeFrom, showUndoBar } from "../../../shared/legacy-recorder.js";
import { notify, toast } from "../../../shared/legacy.js";
import { readSettingText, writeSettingText } from "../../../shared/storage.js";
import { formatDuration } from "../format.js";
import { pauseCurrentPlayer } from "../player/current.js";
import { createPlayer } from "../player/panel.js";
import { isBufferReady, loadBufferSound } from "../player/sound/buffer-sound.js";
import { ElementSound } from "../player/sound/element-sound.js";
import { clearLoop, isLoopComplete, loop } from "../player/state.js";
import { forgetTrimBackup, trimRecording, undoTrim } from "../player/trimming.js";
import { findRecording } from "../storage/recordings.js";
import { clearSelection, takeRequest } from "./selection.js";

const SETTINGS_KEY = "tc_dpadv";
const UNDO_MS = 11000;

/** `place` est déjà dans la page. */
export async function showPlayer(place, recording, redraw) {
  const player = createPlayer(recording);
  const { refs } = player;
  place.replaceChildren(player.panel);
  mountSettings(refs);
  refs.close.addEventListener("click", () => {
    pauseCurrentPlayer();
    clearSelection();
    redraw();
  });
  refs.recognize.addEventListener("click", () => recognizeHere(player));
  refs.trim.addEventListener("click", () => trim(player, redraw));

  if (!isBufferReady(recording)) {
    pauseCurrentPlayer();
    refs.message.textContent = "Chargement…";
  }
  const sound = (await loadBufferSound(recording)) || new ElementSound(recording);
  if (!player.panel.isConnected) return;
  player.use(sound);
  const { startsNow, time } = takeRequest();
  if (time !== null) sound.currentTime = time;
  if (startsNow) player.play();
}

function mountSettings({ settings, toggleSettings }) {
  settings.hidden = readSettingText(SETTINGS_KEY) !== "1";
  toggleSettings.classList.toggle("p", !settings.hidden);
  toggleSettings.addEventListener("click", () => {
    settings.hidden = !settings.hidden;
    toggleSettings.classList.toggle("p", !settings.hidden);
    writeSettingText(SETTINGS_KEY, settings.hidden ? "0" : "1");
  });
}

/** Onglet « Reconnaître », à partir du moment écouté. */
async function recognizeHere({ sound, recording }) {
  if (!sound) return;
  sound.pause();
  const time = sound.currentTime;
  const message = `Analyse de « ${recording.name} » à partir de ${formatDuration(time)}…`;
  recognizeFrom(await recording.blob.arrayBuffer(), time, message);
}

async function trim({ sound, recording }, redraw) {
  if (!sound || !isLoopComplete()) return;
  sound.pause();
  try {
    await trimRecording(recording, { start: loop.start, end: loop.end });
  } catch (error) {
    console.error("Coupe impossible", error);
    notify("Impossible de rogner cet enregistrement.");
    return;
  }
  clearLoop();
  redraw();
  const { id, name, dur } = recording;
  showUndoBar({
    title: "✂️ Rogné",
    detail: `${name} · ${formatDuration(dur)}`,
    duration: UNDO_MS,
    onUndo: async () => {
      const trimmed = await findRecording(id);
      if (!trimmed || !(await undoTrim(trimmed))) return;
      toast("↩️ Rognage annulé", `${trimmed.name} · ${formatDuration(trimmed.dur)}`);
      redraw();
    },
    onExpire: async () => forgetTrimBackup(await findRecording(id)),
  });
}
