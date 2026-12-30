/** Partage du fichier audio d'un enregistrement. */
import { shareFile } from "../../../shared/share-file.js";
import { getFileExtension } from "../format.js";

const FORBIDDEN = /[^\wÀ-ÿ -]/g;

export async function shareRecording(recording) {
  const { name, blob, mime } = recording;
  const fileName = `${name.replace(FORBIDDEN, "").trim()}.${getFileExtension(recording)}`;
  await shareFile(blob, fileName, mime);
}
