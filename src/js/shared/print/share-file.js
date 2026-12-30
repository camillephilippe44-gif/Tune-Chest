/** Envoyer un texte ou un PDF par la fenêtre de partage de l'appareil. */
import { notify } from "../../bridges/common.js";
import { download } from "../save-file.js";

const PDF = "application/pdf";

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

export function createPdfFile(name, bytes) {
  const safeName = name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "ReelMate";
  return new File([bytes], `${safeName}.pdf`, { type: PDF });
}

/** L'appareil sait envoyer un PDF à une autre appli : Messages, Mail, WhatsApp… */
export const canSharePdf = () =>
  Boolean(navigator.share && navigator.canShare?.({ files: [createPdfFile("ReelMate", "")] }));

export async function sendPdf(file) {
  if (!(await tryToShare({ files: [file] }))) downloadPdf(file);
}

export function downloadPdf(file) {
  if (download(file)) notify(`PDF créé : ${file.name}`);
}
