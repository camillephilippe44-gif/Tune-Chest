/** Onglet Dictaphone : enregistrer, réécouter, et retrouver le nom des morceaux. */
import { isSyncOn } from "../../../bridges/account.js";
import { addBandChoice, closeBottomPlayer, isBottomPlayerOpen } from "../../../bridges/recorder.js";
import { updateWakeLock } from "../../../bridges/scores.js";
import { getActiveTab, goToTab, showScreen } from "../../../bridges/common.js";
import { isRecorderTab, RECORDINGS_ONLY } from "../../../shared/recorder-tabs.js";
import { completeMissingAddress } from "../capture/place.js";
import { openChannel, sendMessage } from "../devices/channel.js";
import { createRemoteList } from "../devices/remote-list.js";
import { syncCards } from "../devices/sync-cards.js";
import { formatMegabytes } from "../format.js";
import { listRecordingsSafely } from "../storage/recordings.js";
import { createCompression } from "./compression.js";
import { createFilterBar } from "./filter-bar.js";
import { fillRecordPanel } from "./record-panel.js";
import { createRecordingCard } from "./recording-card.js";
import { render } from "./templates.js";

const ADDRESS_DELAY_MS = 1500;

/** Redessine l'onglet seulement s'il est affiché. */
export function redrawRecorder() {
  if (isRecorderTab(getActiveTab())) showRecorder();
}

export async function showRecorder() {
  if (isBottomPlayerOpen()) closeBottomPlayer();
  setTimeout(updateWakeLock);
  const { content, refs } = render("screen");
  addBandChoice(content, showRecorder);
  if (getActiveTab() === RECORDINGS_ONLY) refs.recordPanel.replaceWith(createRecorderLink());
  else fillRecordPanel(refs.recordPanel, redrawRecorder);
  showScreen(content);

  const recordings = await listRecordingsSafely();
  if (isSyncOn()) await syncWithDevices(recordings);
  if (!refs.list.isConnected) return;
  completeAddressesLater(recordings);
  const cards = recordings.map((recording) => createRecordingCard(recording, redrawRecorder));
  const remote = createRemoteList(recordings, redrawRecorder);
  const list = document.createElement("div");
  const others = document.createElement("div");
  others.append(createCompression(recordings, redrawRecorder), remote.footer);
  const cardsById = new Map(recordings.map(({ id }, index) => [id, cards[index].card]));
  for (const { card, element } of remote.cards) cardsById.set(card.id, element);
  const all = [...recordings, ...remote.cards.map(({ card }) => card)];
  const filterBar = createFilterBar(all, { cards: cardsById, list, others });
  refs.list.replaceChildren(createHeader(recordings, remote.cards.length), filterBar, list, others);
  for (const { show } of cards) show();
}

/** Dans Apprendre, on vient réécouter : un simple bouton mène au dictaphone. */
function createRecorderLink() {
  const { button } = render("recorder-link").refs;
  button.addEventListener("click", () => goToTab("dic"));
  return button;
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
