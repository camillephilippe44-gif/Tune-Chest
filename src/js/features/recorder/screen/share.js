/** Partage du fichier audio : feuille de partage du téléphone, ou téléchargement. */
import { getFileExtension } from "../format.js";

const FORBIDDEN = /[^\wÀ-ÿ -]/g;
const KEEP_URL_MS = 4000;

export async function shareRecording(recording) {
  const { name, blob, mime } = recording;
  const fileName = `${name.replace(FORBIDDEN, "").trim()}.${getFileExtension(recording)}`;
  const files = [new File([blob], fileName, { type: mime })];
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
      console.warn("Partage impossible : téléchargement", error);
    }
  }
  download(blob, fileName);
}

function download(blob, fileName) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), KEEP_URL_MS);
}
