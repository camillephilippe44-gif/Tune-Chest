/** Ouvre un lien d'écoute : dans l'appli du site sur iPhone, sinon dans un nouvel onglet. */
import { isInstalledApp } from "../../shared/legacy.js";
import { getAppUrl, widenChannelSearch } from "./platforms.js";

/** Si l'appli du site n'est pas installée, rien ne s'ouvre : on passe alors par Safari. */
const APP_OPENING_DELAY = 1600;

const isIPadAsMac = () => navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
const isAppleMobile = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || isIPadAsMac();
const isMobile = () => isAppleMobile() || /android/i.test(navigator.userAgent);

export function openLink(link) {
  const url = isMobile() ? widenChannelSearch(link) : link;
  const appUrl = isAppleMobile() && isInstalledApp() ? getAppUrl(url) : null;
  if (!appUrl) {
    openInBrowser(url);
    return;
  }
  let hasLeft = false;
  const watchLeaving = () => {
    if (document.visibilityState === "hidden") hasLeft = true;
  };
  document.addEventListener("visibilitychange", watchLeaving);
  location.href = appUrl;
  setTimeout(() => {
    document.removeEventListener("visibilitychange", watchLeaving);
    if (!hasLeft && document.visibilityState === "visible") openInBrowser(url);
  }, APP_OPENING_DELAY);
}

const openInBrowser = (url) => window.open(url, "_blank", "noopener");
