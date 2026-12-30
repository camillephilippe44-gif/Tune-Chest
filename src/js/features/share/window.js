/** Fenêtre « Partager dans ReelMate ». */
import { openDialog } from "../../shared/dom.js";
import { listPublicGrids } from "../../bridges/grids.js";
import { getSetCategory } from "../../bridges/setlists.js";
import { sendToMusician } from "../../bridges/songs.js";
import { isSignedIn, openAccount } from "../../bridges/common.js";
import { shareText } from "../../shared/share-text.js";
import { createShareContent, describeContent, listLighterContents } from "./content.js";
import { createShareLink, encodeShare } from "./link-code.js";
import { exportMusicXml } from "./files.js";
import { createQrCode, createTooBigMessage, fitsInQrCode } from "./qr-code.js";
import { render } from "./templates.js";

/** Au-delà, les messageries coupent le lien. */
const MAX_LINK_LENGTH = 12000;

/** `shared` : `{ tunes, sets, label, setlist }`. */
export function openShareWindow({ tunes, sets = [], label, setlist }) {
  document.querySelector(".share-dialog")?.remove();
  const content = createShareContent(
    { tunes, sets, setlist },
    { listPublicGrids, getCategory: getSetCategory },
  );
  const { refs } = render("share");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.title.textContent = `👤 Partager : ${label}`;
  refs.content.textContent = describeContent({ tunes, sets, setlist });
  // Un seul morceau : c'est dans son menu « 📤 Exporter ».
  if (tunes.length > 1) refs.musicXml.addEventListener("click", () => exportMusicXml(tunes, label));
  else refs.scoreFile.remove();

  if (isSignedIn()) refs.signedOut.remove();
  else refs.signedIn.remove();
  refs.send.addEventListener("click", () => sendToMusician(content, label, close));
  refs.createAccount.addEventListener("click", () => {
    close();
    openAccount();
  });
  fillLink(refs, content, label);
}

const createLink = async (content) => createShareLink(await encodeShare(content));

async function fillLink({ link: button, qrCode, qrCodePlace }, content, label) {
  let link;
  try {
    link = await createLink(content);
  } catch (error) {
    console.warn("Lien impossible", error);
    button.textContent = "🔗 Lien indisponible";
    return;
  }
  if (link.length > MAX_LINK_LENGTH) {
    button.textContent = "🔗 Trop gros pour un lien : envoie-le à un utilisateur";
    return;
  }
  button.disabled = false;
  button.textContent = "🔗 Envoyer un lien";
  button.addEventListener("click", () => sendLink(link, label));
  qrCode.disabled = false;
  qrCode.addEventListener("click", async () => {
    if (qrCodePlace.hasChildNodes()) qrCodePlace.replaceChildren();
    else qrCodePlace.replaceChildren(await createLightQrCode(content, label));
  });
}

/** Un QR code contient peu : on retire les grilles et l'histoire des morceaux s'il le faut. */
async function createLightQrCode(content, label) {
  for (const lighter of listLighterContents(content)) {
    const link = await createLink(lighter);
    if (fitsInQrCode(link)) return createQrCode(link, label);
  }
  return createTooBigMessage();
}

const sendLink = (link, label) =>
  shareText(`ReelMate · ${label}\nTouche le lien pour l’ajouter à ton appli :\n${link}`);
