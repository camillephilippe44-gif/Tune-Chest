/** QR code d'un lien de partage. */
import { loadLibrary } from "../../shared/legacy-recorder.js";
import { render } from "./templates.js";

const LIBRARY = "vendor/qrcode.min.js";
const SIZE = 240;
/** Au-delà, les carrés sont trop petits pour être lus par un téléphone. */
const MAX_LENGTH = 2600;

export const fitsInQrCode = (link) => link.length <= MAX_LENGTH;

export async function createQrCode(link, label) {
  try {
    await loadLibrary(LIBRARY, () => Boolean(window.QRCode));
  } catch (error) {
    console.warn("Bibliothèque absente", error);
    return createMessage("QR code indisponible.");
  }
  const { content, refs } = render("qr-code");
  refs.help.textContent =
    `Fais scanner ce code avec l’appareil photo du téléphone : « ${label} »` +
    " s’ouvre dans ReelMate.";
  const { QRCode } = window;
  const options = { text: link, width: SIZE, height: SIZE, correctLevel: QRCode.CorrectLevel.L };
  try {
    new QRCode(refs.image, options);
  } catch (error) {
    console.warn("QR code impossible", error);
    return createTooBigMessage();
  }
  return content;
}

export const createTooBigMessage = () =>
  createMessage(
    "Trop d’informations pour un QR code : partage plutôt une seule suite ou un seul morceau," +
      " ou envoie le lien.",
  );

function createMessage(text) {
  const { content, refs } = render("qr-code-error");
  refs.message.textContent = text;
  return content;
}
