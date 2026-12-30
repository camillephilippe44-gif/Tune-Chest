/** Envoyer un texte ou un PDF par la fenêtre de partage de l'appareil. */
import { notify } from "../../bridges/common.js";
import { download } from "../save-file.js";

/** Fenêtre de partage de l'appareil. Rend `true` si elle s'est ouverte, même annulée. */
export async function tryToShare(content) {
  if (!navigator.share || (content.files && !navigator.canShare?.(content))) return false;
  try {
    await navigator.share(content);
    return true;
  } catch (error) {
    return error?.name === "AbortError";
  }
}

/** Partage un fichier PDF, ou le télécharge si l'appareil ne sait pas le partager. */
export async function sharePdf(name, bytes) {
  const safeName = name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "ReelMate";
  const file = new File([bytes], `${safeName}.pdf`, { type: "application/pdf" });
  if (await tryToShare({ files: [file] })) return;
  download(file);
  notify(`PDF créé : ${file.name}`);
}
