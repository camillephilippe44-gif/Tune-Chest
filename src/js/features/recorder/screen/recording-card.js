/** Carte d'un enregistrement dans la liste, et ses boutons. */
import { setTextOrRemove } from "../../../shared/dom.js";
import { confirmAction, notify, saveData, toast } from "../../../bridges/common.js";
import { describeDetails } from "../details/details-form.js";
import { openEditDialog } from "../details/edit-dialog.js";
import { formatDate, formatDuration, formatSize, isAac, isMp3 } from "../format.js";
import { getCurrentPlayer } from "../player/current.js";
import { openReview } from "../recognition/review/window.js";
import { forgetScan } from "../recognition/scan-store.js";
import { scanRecording, stopScan } from "../recognition/scan.js";
import {
  findOrAddTune,
  linkWholeRecording,
  removeRecordingFromTunes,
} from "../recognition/tune-links.js";
import { pickTune } from "../recognition/tune-picker.js";
import { deleteRecording } from "../storage/recordings.js";
import { createLinkedTunes, createRecognitionRow } from "./recognition-row.js";
import { clearSelection, getSelectedId, selectRecording } from "./selection.js";
import { shareRecording } from "./share.js";
import { render } from "./templates.js";

const CONTROLS = "button, a, input, select, textarea";

/** `redraw` : redessine tout l'onglet. */
export function createRecordingCard(recording, redraw) {
  const { refs } = render("recording-card");
  const isSelected = getSelectedId() === recording.id;
  refs.card.dataset.dc = recording.id; // Repère de comfort/row-anchor.js : la carte ne saute pas à l'écran.
  refs.card.classList.toggle("selected", isSelected);
  refs.name.textContent = recording.name;
  refs.facts.textContent = describeFile(recording);
  setTextOrRemove(refs.details, describeDetails(recording));
  setTextOrRemove(refs.note, recording.note);
  refs.open.textContent = isSelected ? "🔊" : "▶";
  refs.open.classList.toggle("p", isSelected);
  mountButtons(refs, recording, redraw);
  mountRecognition(refs, recording, redraw);
  return refs.card;
}

function describeFile(recording) {
  const format = (isAac(recording) && "AAC") || (isMp3(recording) && "MP3");
  const { dur, t: date, blob } = recording;
  const parts = [formatDuration(dur), formatDate(date), formatSize(blob.size), format];
  return parts.filter(Boolean).join(" · ");
}

function mountButtons(refs, recording, redraw) {
  const open = () => {
    selectRecording(recording.id, { startsNow: true });
    redraw();
  };
  refs.card.addEventListener("click", ({ target }) => {
    if (!target.closest(CONTROLS) && getSelectedId() !== recording.id) open();
  });
  refs.open.addEventListener("click", () => {
    const player = getSelectedId() === recording.id && getCurrentPlayer();
    if (player) player.toggle();
    else open();
  });
  refs.edit.addEventListener("click", () => openEditDialog(recording, redraw));
  refs.share.addEventListener("click", () => shareRecording(recording));
  refs.remove.addEventListener("click", () => remove(recording, redraw));
}

async function remove({ id, name }, redraw) {
  const question = `Supprimer « ${name} » ? Il sera effacé de cet appareil.`;
  if (!(await confirmAction(question))) return;
  await deleteRecording(id);
  stopScan(id);
  forgetScan(id);
  if (removeRecordingFromTunes(id)) saveData();
  if (getSelectedId() === id) clearSelection();
  redraw();
}

function mountRecognition(refs, recording, redraw) {
  const { id, links = [] } = recording;
  const listen = (time) => {
    const player = getSelectedId() === id && getCurrentPlayer();
    if (player) {
      player.sound.currentTime = time;
      player.play();
    } else {
      selectRecording(id, { startsNow: true, time });
      redraw();
    }
  };
  if (links.length) refs.tunes.append(...createLinkedTunes(links, listen));
  else refs.tunes.remove();
  const actions = {
    scan: () => {
      scanRecording(id);
      redraw();
    },
    link: () => linkByName(recording, redraw),
    review: () => openReview(recording, redraw),
  };
  refs.recognition.append(createRecognitionRow(recording, actions));
}

async function linkByName(recording, redraw) {
  const entry = await pickTune();
  if (!entry) return;
  const tune = findOrAddTune(entry);
  if (!tune) {
    notify("Impossible d’ajouter ce morceau.");
    return;
  }
  await linkWholeRecording(recording, tune, entry.k);
  toast("🔗 Enregistrement lié", tune.title);
  redraw();
}
