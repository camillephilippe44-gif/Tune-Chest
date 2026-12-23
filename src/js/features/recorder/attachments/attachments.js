/** Fichiers audio joints à une fiche : les écouter, en ajouter, les retirer. */
import { loadTemplates } from "../../../shared/dom.js";
import { closeBottomPlayer } from "../../../shared/legacy-recorder.js";
import { confirmAction, translate } from "../../../shared/legacy.js";
import { formatDuration } from "../format.js";
import { AUDIO_FILE_TYPES, importAudioFile } from "../import-file.js";
import { isOpenAtBottom, openBottomPlayer } from "../player/bottom-player.js";
import { listAttachments } from "../storage/attachments.js";
import { deleteRecording, saveRecording } from "../storage/recordings.js";
import html from "./attachments.html";

const render = loadTemplates(html);

/** `key` : la fiche, comme `t:123` (voir storage/attachments.js). La liste se remplit ensuite. */
export function createAttachments(key) {
  const { refs } = render("attachments");
  const { list, importing, importLabel, file } = refs;
  const label = importLabel.textContent;
  const update = async () => {
    const recordings = await listAttachments(key);
    list.replaceChildren(...recordings.map(createItem), importing);
  };
  const createItem = (recording) => createAttachment(recording, key, update);

  // La carte autour ne doit pas se replier.
  list.addEventListener("click", (event) => event.stopPropagation());
  list.addEventListener("change", (event) => event.stopPropagation());
  file.accept = AUDIO_FILE_TYPES;
  file.addEventListener("change", async () => {
    const [chosen] = file.files;
    file.value = "";
    if (!chosen) return;
    importLabel.textContent = translate("Lecture du fichier…");
    const recording = await importAudioFile(chosen, key);
    importLabel.textContent = translate(label);
    await update();
    if (recording) openBottomPlayer(recording);
  });
  update();
  return list;
}

function createAttachment(recording, key, onChange) {
  const { refs } = render("attachment");
  refs.open.textContent = `▶ ${recording.name} · ${formatDuration(recording.dur)}`;
  refs.open.addEventListener("click", () => openBottomPlayer(recording, true));
  refs.remove.addEventListener("click", async () => {
    await detach(recording, key);
    onChange();
  });
  return refs.attachment;
}

/** Un fichier importé disparaît avec sa dernière fiche ; un enregistrement reste au dictaphone. */
async function detach(recording, key) {
  const others = (recording.att || []).filter((other) => other !== key);
  if (others.length || !recording.imp) {
    if (others.length) recording.att = others;
    else delete recording.att;
    await saveRecording(recording);
    return;
  }
  const question = `Retirer « ${recording.name} » ? Le fichier est supprimé de cet appareil.`;
  if (!(await confirmAction(question))) return;
  await deleteRecording(recording.id);
  if (isOpenAtBottom(recording.id)) closeBottomPlayer();
}
