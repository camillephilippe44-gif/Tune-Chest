/** Écran « Installer et partager » : QR code, lien, explications. */
import { askText, notify, showScreen } from "../../bridges/common.js";
import { hideInstallBanner } from "./banner.js";
import { createInstructions, render } from "./instructions.js";
import { canPromptInstall, promptInstall } from "./prompt.js";
import { isInstalledApp } from "../../shared/device.js";

const APP_URL = "https://camillephilippe44-gif.github.io/Tune-Chest/";

export function showInstallScreen() {
  hideInstallBanner();
  const { content, refs } = render("screen");
  refs.url.textContent = APP_URL;
  refs.copy.addEventListener("click", copyLink);
  if (navigator.share) refs.share.addEventListener("click", shareLink);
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

async function copyLink() {
  try {
    await navigator.clipboard.writeText(APP_URL);
    notify("Lien copié");
  } catch {
    await askText("Copie ce lien :", APP_URL);
  }
}

async function shareLink() {
  try {
    await navigator.share({
      title: "ReelMate",
      text: "ReelMate, le compagnon des sessions de musique irlandaise :",
      url: APP_URL,
    });
  } catch {
    // La personne a refermé la fenêtre de partage.
  }
}
