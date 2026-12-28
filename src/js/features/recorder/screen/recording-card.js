/** Carte d'un enregistrement dans la liste : son nom, et tout le reste quand on la déplie. */
import { setTextOrRemove } from "../../../shared/dom.js";
import { confirmAction, notify, saveData, toast } from "../../../bridges/common.js";
import { describeDetails } from "../details/details-form.js";
import { openEditDialog } from "../details/edit-dialog.js";
import { formatDate, formatDuration, formatSize, isAac, isMp3 } from "../format.js";
import { forgetState } from "../player/state.js";
import { findOrAddTune } from "../recognition/add-tune.js";
import { openReview } from "../recognition/review/window.js";
import { forgetScan } from "../recognition/scan-store.js";
import { scanRecording, stopScan } from "../recognition/scan.js";
import { linkWholeRecording, removeRecordingFromTunes } from "../recognition/tune-links.js";
import { pickTune } from "../recognition/tune-picker.js";
import { deleteRecording } from "../storage/recordings.js";
import { createLinkedTunes, createRecognitionRow } from "./recognition-row.js";
import { closeCard, isOpen, takeRequest, toggleOpen } from "./open-cards.js";
import { shareRecording } from "./share.js";
import { closeTabPlayer, createTabPlayer, listenFrom, showTabPlayer } from "./tab-player.js";
import { render } from "./templates.js";

/**
 * Une ligne avec le nom ; dépliée, les infos puis le lecteur de cet enregistrement.
 * Rend `{ card, show }` ; `show` est à appeler quand la carte est dans la page.
 * `redraw` : redessine tout l'onglet.
 */
export function createRecordingCard(recording, redraw) {
  const { id, name } = recording;
  const { card, toggle, ...refs } = render("recording-card").refs;
  let player = null;
  card.dataset.dc = id; // Repère de comfort/row-anchor.js : la carte ne saute pas à l'écran.
  refs.name.textContent = name;
  const unfold = () => {
    const details = createDetails(recording, redraw);
    ({ player } = details);
    card.append(details.content);
    showArrow();
  };
  const showArrow = () => {
    card.classList.toggle("is-open", isOpen(id));
    toggle.setAttribute("aria-expanded", isOpen(id));
    refs.arrow.textContent = isOpen(id) ? "▴" : "▾";
  };
  toggle.addEventListener("click", () => {
    if (toggleOpen(id)) {
      unfold();
      showTabPlayer(player, { startsNow: false });
      return;
    }
    closeTabPlayer(player);
    card.lastElementChild.remove();
    showArrow();
  });
  if (isOpen(id)) unfold();
  else showArrow();
  return { card, show: () => player && showRequested(card, player) };
}

/** Après un import, ou depuis une fiche : la carte demandée vient sous les yeux. */
function showRequested(card, player) {
  const request = takeRequest(player.recording.id);
  showTabPlayer(player, request);
  if (request) card.scrollIntoView({ block: "nearest" });
}

function createDetails(recording, redraw) {
  const { content, ...refs } = render("recording-content").refs;
  const player = createTabPlayer(recording, redraw);
  refs.facts.textContent = describeFile(recording);
  setTextOrRemove(refs.details, describeDetails(recording));
  setTextOrRemove(refs.note, recording.note);
  refs.edit.addEventListener("click", () => openEditDialog(recording, redraw));
  refs.share.addEventListener("click", () => shareRecording(recording));
  refs.remove.addEventListener("click", () => remove(player, redraw));
  mountRecognition(refs, player, redraw);
  content.append(player.panel);
  return { content, player };
}

function describeFile(recording) {
  const format = (isAac(recording) && "AAC") || (isMp3(recording) && "MP3");
  const { dur, t: date, blob } = recording;
  const parts = [formatDuration(dur), formatDate(date), formatSize(blob.size), format];
  return parts.filter(Boolean).join(" · ");
}

async function remove(player, redraw) {
  const { id, name } = player.recording;
  const question = `Supprimer « ${name} » ? Il sera effacé de cet appareil.`;
  if (!(await confirmAction(question))) return;
  closeTabPlayer(player);
  await deleteRecording(id);
  stopScan(id);
  forgetScan(id);
  if (removeRecordingFromTunes(id)) saveData();
  closeCard(id);
  forgetState(id);
  redraw();
}

function mountRecognition(refs, player, redraw) {
  const { recording } = player;
  const { id, links = [] } = recording;
  const listen = (time) => listenFrom(player, time);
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
  const tune = findOrAddTune(entry, { isToLearn: !entry.mine });
  if (!tune) {
    notify("Impossible d’ajouter ce morceau.");
    return;
  }
  await linkWholeRecording(recording, tune, entry.k);
  toast("🔗 Enregistrement lié", tune.title);
  redraw();
}
