/** Boutons « Imprimer », « Envoyer en PDF » et « Télécharger le PDF », les mêmes partout. */
import { loadTemplates } from "../dom.js";
import { isAppleMobile } from "../device.js";
import html from "./output-buttons.html";
import { canSharePdf, createPdfFile, downloadPdf, sendPdf } from "./share-file.js";

const render = loadTemplates(html);

/** `createPdf()` rend les octets du fichier ; `name` : son nom, sans « .pdf ». */
export function createOutputButtons({ name, print, createPdf }) {
  const { buttons, ...refs } = render("output-buttons").refs;
  const createFile = () => createPdfFile(name, createPdf());
  refs.print.addEventListener("click", print);
  refs.send.addEventListener("click", () => sendPdf(createFile()));
  refs.save.addEventListener("click", () => downloadPdf(createFile()));
  if (!canSharePdf()) refs.send.remove();
  // Sur iPhone et iPad, « Enregistrer dans Fichiers » est dans la fenêtre d'envoi.
  else if (isAppleMobile()) refs.save.remove();
  return buttons;
}
