/**
 * Lecteur d'un enregistrement déplié. Plusieurs peuvent être ouverts : un seul a le son, les autres
 * gardent leur place et leur forme d'onde, et le reprennent avec leur bouton ▶.
 */
import { recognizeFrom, showUndoBar } from "../../../bridges/recorder.js";
import { notify, toast, translate } from "../../../bridges/common.js";
import { readSettingText, writeSettingText } from "../../../shared/storage.js";
import { formatDuration } from "../format.js";
import { getCurrentPlayer, pauseCurrentPlayer } from "../player/current.js";
import { createPlayer } from "../player/panel.js";
import { isBufferReady, loadBufferSound, unlockBufferSound } from "../player/sound/buffer-sound.js";
import { ElementSound } from "../player/sound/element-sound.js";
import { forgetState, isLoopComplete } from "../player/state.js";
import { forgetTrimBackup, trimRecording, undoTrim } from "../player/trimming.js";
import { findRecording } from "../storage/recordings.js";

const SETTINGS_KEY = "tc_dpadv";
const UNDO_MS = 11000;

/** Enregistrement qui a le son, ou qui l'attend : `{ id, startsNow }`. */
let active = { id: null, startsNow: false };

export function createTabPlayer(recording, redraw) {
  const player = createPlayer(recording, { wake: (asked) => giveSound(asked, true) });
  const { refs } = player;
  // Le nom est déjà sur la carte, qui se replie : pas besoin de les répéter.
  refs.name.remove();
  refs.close.remove();
  mountSettings(refs);
  refs.recognize.addEventListener("click", () => recognizeHere(player));
  refs.trim.addEventListener("click", () => trim(player, redraw));
  return player;
}

/** Le lecteur vient d'arriver dans la page. `request` : `{ startsNow }` si on vient de l'ouvrir. */
export function showTabPlayer(player, request) {
  player.showWaveform();
  const isActive = active.id === player.recording.id;
  // On n'interrompt pas l'écoute d'un autre enregistrement : celui-ci attendra son bouton ▶.
  const canPrepare = request && !isSomethingPlaying();
  if (request?.startsNow) giveSound(player, true);
  else if (isActive) giveSound(player, active.startsNow);
  else if (canPrepare) giveSound(player, false);
}

const isSomethingPlaying = () => getCurrentPlayer()?.sound?.isPaused === false;

async function giveSound(player, startsNow) {
  const { recording, refs } = player;
  const previous = getCurrentPlayer();
  if (previous && previous !== player) previous.release();
  else if (active.id !== recording.id) pauseCurrentPlayer();
  const asked = { id: recording.id, startsNow };
  active = asked;
  if (startsNow) unlockBufferSound();
  if (!isBufferReady(recording)) {
    refs.preparing.textContent = translate("Chargement…");
    refs.preparing.hidden = false;
  }
  const buffered = await loadBufferSound(recording);
  refs.preparing.hidden = true;
  if (active !== asked || !player.panel.isConnected) return;
  player.use(buffered || new ElementSound(recording));
  if (startsNow) player.play();
  asked.startsNow = false;
}

/** Joue à partir de ce moment, en secondes. */
export function listenFrom(player, time) {
  player.seek(time);
  if (player.sound) player.play();
  else giveSound(player, true);
}

/** La carte se replie : le son s'arrête, sa place est gardée. */
export function closeTabPlayer(player) {
  player.release();
  if (active.id === player.recording.id) active = { id: null, startsNow: false };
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
async function recognizeHere({ sound, time, recording }) {
  sound?.pause();
  const message = `Analyse de « ${recording.name} » à partir de ${formatDuration(time)}…`;
  recognizeFrom(await recording.blob.arrayBuffer(), time, message);
}

async function trim(player, redraw) {
  const { recording, state } = player;
  const { start, end } = state.loop;
  if (!isLoopComplete(state.loop)) return;
  closeTabPlayer(player);
  try {
    await trimRecording(recording, { start, end });
  } catch (error) {
    console.error("Coupe impossible", error);
    notify("Impossible de rogner cet enregistrement.");
    return;
  }
  const { id, name, dur } = recording;
  forgetState(id);
  redraw();
  showUndoBar({
    title: "✂️ Rogné",
    detail: `${name} · ${formatDuration(dur)}`,
    duration: UNDO_MS,
    onUndo: async () => {
      const trimmed = await findRecording(id);
      if (!trimmed || !(await undoTrim(trimmed))) return;
      forgetState(id);
      toast("↩️ Rognage annulé", `${trimmed.name} · ${formatDuration(trimmed.dur)}`);
      redraw();
    },
    onExpire: async () => forgetTrimBackup(await findRecording(id)),
  });
}
