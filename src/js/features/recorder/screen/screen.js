/** Onglet Dictaphone : enregistrer, réécouter, et retrouver le nom des morceaux. */
import { isSyncOn } from "../../../bridges/account.js";
import { addBandChoice, closeBottomPlayer, isBottomPlayerOpen } from "../../../bridges/recorder.js";
import { updateWakeLock } from "../../../bridges/scores.js";
import { getActiveTab, notify, showScreen, toast } from "../../../bridges/common.js";
import { compressRecording } from "../audio/compress.js";
import { completeMissingAddress } from "../capture/place.js";
import { openChannel, sendMessage } from "../devices/channel.js";
import { createRemoteList } from "../devices/remote-list.js";
import { syncCards } from "../devices/sync-cards.js";
import { formatMegabytes, isWav } from "../format.js";
import { isScanning } from "../recognition/scan.js";
import { listRecordingsSafely } from "../storage/recordings.js";
import { createFilterBar } from "./filter-bar.js";
import { fillRecordPanel } from "./record-panel.js";
import { createRecordingCard } from "./recording-card.js";
import { render } from "./templates.js";

const ADDRESS_DELAY_MS = 1500;
const MEGABYTE = 1048576;

/** Redessine l'onglet seulement s'il est affiché. */
export function redrawRecorder() {
  if (getActiveTab() === "dic") showRecorder();
}

export async function showRecorder() {
  if (isBottomPlayerOpen()) closeBottomPlayer();
  setTimeout(updateWakeLock);
  const { content, refs } = render("screen");
  addBandChoice(content, showRecorder);
  fillRecordPanel(refs.recordPanel, redrawRecorder);
  showScreen(content);

  const recordings = await listRecordingsSafely();
  if (isSyncOn()) await syncWithDevices(recordings);
  if (!refs.list.isConnected) return;
  completeAddressesLater(recordings);
  const cards = recordings.map((recording) => createRecordingCard(recording, redrawRecorder));
  const remote = createRemoteList(recordings, redrawRecorder);
  const list = document.createElement("div");
  const others = document.createElement("div");
  others.append(createCompression(recordings), remote.footer);
  const cardsById = new Map(recordings.map(({ id }, index) => [id, cards[index].card]));
  for (const { card, element } of remote.cards) cardsById.set(card.id, element);
  const all = [...recordings, ...remote.cards.map(({ card }) => card)];
  const filterBar = createFilterBar(all, { cards: cardsById, list, others });
  refs.list.replaceChildren(createHeader(recordings, remote.cards.length), filterBar, list, others);
  for (const { show } of cards) show();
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

function createHeader(recordings, remoteCount) {
  if (!recordings.length && !remoteCount) return render("no-recording").content;
  const { content, refs } = render("list-header");
  const count = recordings.length;
  const size = recordings.reduce((total, { blob }) => total + blob.size, 0);
  refs.summary.textContent = `${count} · ${formatMegabytes(size)} sur cet appareil`;
  refs.elsewhere.textContent = remoteCount ? `· ${remoteCount} ailleurs` : "";
  return content;
}

function createCompression(recordings) {
  const wavFiles = recordings.filter((one) => isWav(one) && !isScanning(one.id));
  if (!wavFiles.length) return "";
  const { content, refs } = render("compress-all");
  mountCompression(refs.compressAll, wavFiles);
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
