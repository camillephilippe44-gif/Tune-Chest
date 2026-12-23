/** Onglet Dictaphone : enregistrer, réécouter, et retrouver le nom des morceaux. */
import { isSyncOn } from "../../../shared/legacy-account.js";
import { closeBottomPlayer, isBottomPlayerOpen } from "../../../shared/legacy-recorder.js";
import { updateWakeLock } from "../../../shared/legacy-scores.js";
import { getActiveTab, notify, showScreen, toast } from "../../../shared/legacy.js";
import { compressRecording } from "../audio/compress.js";
import { completeMissingAddress } from "../capture/place.js";
import { openChannel, sendMessage } from "../devices/channel.js";
import { createRemoteList } from "../devices/remote-list.js";
import { syncCards } from "../devices/sync-cards.js";
import { formatMegabytes, isWav } from "../format.js";
import { pauseCurrentPlayer } from "../player/current.js";
import { isScanning } from "../recognition/scan.js";
import { listRecordingsSafely } from "../storage/recordings.js";
import { fillRecordPanel } from "./record-panel.js";
import { createRecordingCard } from "./recording-card.js";
import { clearSelection, getSelectedId } from "./selection.js";
import { showPlayer } from "./tab-player.js";
import { render } from "./templates.js";

const ADDRESS_DELAY_MS = 1500;
const MEGABYTE = 1048576;
const plural = (count) => (count > 1 ? "s" : "");

/** Redessine l'onglet seulement s'il est affiché. */
export function redrawRecorder() {
  if (getActiveTab() === "dic") showRecorder();
}

export async function showRecorder() {
  if (isBottomPlayerOpen()) closeBottomPlayer();
  setTimeout(updateWakeLock);
  const { content, refs } = render("screen");
  fillRecordPanel(refs.recordPanel, redrawRecorder);
  showScreen(content);

  const recordings = await listRecordingsSafely();
  if (isSyncOn()) await syncWithDevices(recordings);
  if (!refs.list.isConnected) return;
  completeAddressesLater(recordings);
  refs.list.replaceChildren(
    createHeader(recordings),
    ...recordings.map((recording) => createRecordingCard(recording, redrawRecorder)),
    createRemoteList(recordings, redrawRecorder),
  );
  showSelection(refs.player, recordings);
}

async function syncWithDevices(recordings) {
  try {
    await syncCards(recordings);
  } catch (error) {
    console.warn("Fiches des enregistrements", error);
  }
  openChannel();
  sendMessage({ t: "hi" });
}

function completeAddressesLater(recordings) {
  setTimeout(async () => {
    if (await completeMissingAddress(recordings)) redrawRecorder();
  }, ADDRESS_DELAY_MS);
}

function showSelection(place, recordings) {
  const selected = recordings.find(({ id }) => id === getSelectedId());
  if (selected) {
    showPlayer(place, selected, redrawRecorder);
    return;
  }
  clearSelection();
  pauseCurrentPlayer();
  if (recordings.length) place.append(render("choose-recording").content);
}

function createHeader(recordings) {
  if (!recordings.length) return render("no-recording").content;
  const { content, refs } = render("list-header");
  const count = recordings.length;
  const size = recordings.reduce((total, { blob }) => total + blob.size, 0);
  const label = `${count} enregistrement${plural(count)} · gardés sur cet appareil`;
  refs.summary.textContent = `${label} · ${formatMegabytes(size)}`;
  const wavFiles = recordings.filter((one) => isWav(one) && !isScanning(one.id));
  if (wavFiles.length) mountCompression(refs.compressAll, wavFiles);
  else refs.compressAll.remove();
  return content;
}

function mountCompression(button, recordings) {
  const count = recordings.length;
  button.textContent = `🗜 Compresser les WAV (${count})`;
  button.addEventListener("click", async () => {
    button.disabled = true;
    let done = 0;
    let freedBytes = 0;
    for (const [index, { id, blob }] of recordings.entries()) {
      button.textContent = `🗜 ${index + 1} / ${count}…`;
      const compressed = await compressRecording(id);
      if (!compressed) continue;
      done++;
      freedBytes += blob.size - compressed.blob.size;
    }
    const freed = Math.round(freedBytes / MEGABYTE);
    toast("🗜 Compression terminée", `${done} / ${count} · ${freed} Mo libérés`);
    if (!done) notify("Compression impossible sur cet appareil.");
    redrawRecorder();
  });
}
