/** Écran « Installer et partager » : QR code, lien, explications. */
import { askText, notify, showScreen, translate } from "../../bridges/common.js";
import { hideInstallBanner } from "./banner.js";
import { createInstructions, render } from "./instructions.js";
import { createEmailLink, getPublicUrl, getSubject, writeMessage } from "./message.js";
import { canPromptInstall, promptInstall } from "./prompt.js";
import { getAppName } from "../../shared/apps.js";
import { isInstalledApp } from "../../shared/device.js";

export function showInstallScreen() {
  hideInstallBanner();
  const { content, refs } = render("screen");
  const url = getPublicUrl();
  refs.name.textContent = `📲 ${getAppName()}`;
  refs.present.textContent = `💬 Présenter ${getAppName()}`;
  refs.url.textContent = url;
  refs.copyLink.addEventListener("click", () => copy(url, "Lien copié", "Copie ce lien :"));
  const message = writeMessage(translate);
  refs.message.textContent = message;
  refs.email.href = createEmailLink(translate(getSubject()), message);
  refs.copy.addEventListener("click", () => copy(message, "Message copié", "Copie ce message :"));
  if (navigator.share) refs.share.addEventListener("click", () => shareMessage(message));
  else refs.share.remove();
  refs.thisDevice.append(createDeviceStatus());
  showScreen(content);
}

function createDeviceStatus() {
  if (isInstalledApp()) return render("already-installed").content;
  if (canPromptInstall()) {
    const { content, refs } = render("one-tap");
    refs.install.addEventListener("click", promptInstall);
    return content;
  }
  const { content, refs } = render("by-hand");
  refs.instructions.append(createInstructions());
  return content;
}

async function copy(text, confirmation, question) {
  try {
    await navigator.clipboard.writeText(text);
    notify(confirmation);
  } catch {
    await askText(question, text);
  }
}

/** Le lien est dans le message : le donner à part l'écrirait deux fois. */
async function shareMessage(text) {
  try {
    await navigator.share({ title: getAppName(), text });
  } catch {
    // La personne a refermé la fenêtre de partage.
  }
}
