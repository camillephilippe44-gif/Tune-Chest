/**
 * Bouton « Lire dans le lecteur ReelMate », qui donne la vitesse et la boucle A-B. Un audio Google
 * Drive se charge tout seul en mémoire et n'est pas gardé sur l'appareil ; si Google refuse, on
 * choisit le fichier. Pour un autre site, le fichier choisi est rangé dans le dictaphone.
 */
import { translate } from "../../bridges/common.js";
import {
  createTemporaryRecording,
  importRecording,
  listAudioFileTypes,
} from "../../bridges/recorder.js";
import { downloadDriveAudio } from "../../shared/google-drive.js";

const CHOOSE_ON_DEVICE = "Choisis le fichier sur ton appareil";
const CHOOSE_IN_DRIVE = "Choisis le même fichier dans l’appli Google Drive";
const DRIVE_REFUSED =
  "Google n’a pas envoyé le fichier. Réessaie plus tard, ou touche encore le bouton pour choisir " +
  "le même fichier dans l’appli Google Drive.";

/** `source` : `{ key, name, direct, isDrive }` ; `onReady` reçoit l'enregistrement à ouvrir. */
export function mountImportButton(refs, source, onReady) {
  const { panel, importing, importLabel, file } = refs;
  const label = importLabel.textContent;
  const importFile = async (audioFile) => {
    importLabel.textContent = translate("Lecture du fichier…");
    const read = source.direct ? createTemporaryRecording : importRecording;
    const recording = await read(audioFile, source.key);
    importLabel.textContent = translate(label);
    // Le lecteur a pu être fermé, ou remplacé par un autre, pendant ce temps.
    if (recording && panel.isConnected) onReady(recording);
  };

  file.accept = listAudioFileTypes();
  file.addEventListener("change", () => {
    const [chosen] = file.files;
    file.value = "";
    if (chosen) importFile(chosen);
  });
  if (source.direct) mountDriveLoading(refs, source, importFile);
  else importing.title = source.isDrive ? CHOOSE_IN_DRIVE : CHOOSE_ON_DEVICE;
}

function mountDriveLoading({ importing, importLabel, error }, { direct, name }, importFile) {
  const label = importLabel.textContent;
  let isBusy = false;
  const loadFromDrive = async (event) => {
    event.preventDefault();
    if (isBusy) return;
    isBusy = true;
    importLabel.textContent = translate("Chargement…");
    const audioFile = await downloadDriveAudio(direct, name);
    if (audioFile) {
      await importFile(audioFile);
    } else {
      // Le prochain toucher ouvre le choix du fichier.
      importing.removeEventListener("click", loadFromDrive);
      importing.title = CHOOSE_IN_DRIVE;
      importLabel.textContent = translate(label);
      error.textContent = DRIVE_REFUSED;
      error.hidden = false;
    }
    isBusy = false;
  };
  importing.addEventListener("click", loadFromDrive);
}
