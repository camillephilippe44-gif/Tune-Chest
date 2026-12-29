/** Bandeau « Installe ReelMate », en bas de l'écran. */
import { createInstructions, isPhoneOrTablet, render } from "./instructions.js";
import { canPromptInstall, promptInstall } from "./prompt.js";
import { getAppName } from "../../shared/apps.js";
import { isInstalledApp } from "../../shared/device.js";

const DISMISSED_KEY = "tc_instx";
const DISMISSED_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

let banner = null;

export function showInstallBanner() {
  if (banner || isInstalledApp() || wasDismissedRecently()) return;
  if (!canPromptInstall() && !isPhoneOrTablet()) return;

  const { content, refs } = render("banner");
  refs.name.textContent = `Installe ${getAppName()}`;
  if (canPromptInstall()) {
    refs.install.addEventListener("click", promptInstall);
  } else {
    refs.install.remove();
    refs.description.replaceChildren(createInstructions());
  }
  refs.later.addEventListener("click", () => {
    rememberDismissal();
    hideInstallBanner();
  });
  banner = refs.banner;
  document.body.append(content);
}

export function hideInstallBanner() {
  banner?.remove();
  banner = null;
}

function wasDismissedRecently() {
  try {
    const dismissedAt = Number(localStorage.getItem(DISMISSED_KEY)) || 0;
    return dismissedAt > Date.now() - DISMISSED_DAYS * DAY_MS;
  } catch {
    return false;
  }
}

function rememberDismissal() {
  try {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
  } catch (error) {
    console.warn("Choix non enregistré", error);
  }
}
