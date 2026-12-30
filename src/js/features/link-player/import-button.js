/**
 * Vitesse et boucle A-B pour un lien : le lecteur du dictaphone. Un audio Google Drive se charge
 * tout seul en mémoire (bouton « ⚙️ Réglages ») et n'est pas gardé sur l'appareil ; si Google
 * refuse, on choisit le fichier. Pour un autre site, le fichier choisi est rangé dans le dictaphone.
 */
import { translate } from "../../bridges/common.js";
import {
  createTemporaryRecording,
  importRecording,
  listAudioFileTypes,
  prepareRecordingSound,
  unlockRecordingSound,
} from "../../bridges/recorder.js";
import { downloadDriveAudio } from "../../shared/google-drive.js";

const CHOOSE_ON_DEVICE = "Choisis le fichier sur ton appareil";
const CHOOSE_IN_DRIVE = "Choisis le même fichier dans l’appli Google Drive";
const DRIVE_REFUSED =
  "Google n’a pas envoyé le fichier. Réessaie plus tard, ou choisis le même fichier dans l’appli " +
  "Google Drive.";

/** `source` : `{ key, name, direct, isDrive }` ; `onReady` reçoit l'enregistrement à ouvrir. */
export function mountImportButton(refs, source, onReady) {
  const { panel, importing, importLabel, file } = refs;
  const importFile = async (audioFile) => {
    const label = importLabel.textContent;
    importLabel.textContent = translate("Lecture du fichier…");
    const read = source.direct ? createTemporaryRecording : importRecording;
    const recording = await read(audioFile, source.key);
    if (recording?.isTemporary) await prepareRecordingSound(recording);
    importLabel.textContent = label;
    // Le lecteur a pu être fermé, ou remplacé par un autre, pendant ce temps.
    if (recording && panel.isConnected) onReady(recording);
  };

  file.accept = listAudioFileTypes();
  file.addEventListener("change", () => {
    const [chosen] = file.files;
    file.value = "";
    if (chosen) importFile(chosen);
  });
  importing.title = source.isDrive ? CHOOSE_IN_DRIVE : CHOOSE_ON_DEVICE;
  if (source.direct) mountSettingsButton(refs, source, importFile);
}

/** Le son continue pendant le chargement. */
function mountSettingsButton(refs, { direct, name }, importFile) {
  const { importing, settings, error } = refs;
  const label = settings.textContent;
  settings.hidden = false;
  importing.hidden = true;
  settings.addEventListener("click", async () => {
    unlockRecordingSound();
    settings.disabled = true;
    settings.textContent = translate("Chargement…");
    const audioFile = await downloadDriveAudio(direct, name);
    if (audioFile) await importFile(audioFile);
    settings.disabled = false;
    settings.textContent = label;
    if (audioFile) return;
    settings.hidden = true;
    importing.hidden = false;
    error.textContent = DRIVE_REFUSED;
    error.hidden = false;
  });
}
