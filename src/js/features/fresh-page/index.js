/**
 * Page à jour : pendant les minutes qui suivent une publication, GitHub Pages peut encore donner
 * l'ancienne page d'accueil, qui réclame des fichiers disparus ou changés. On recharge alors une
 * fois, à une adresse qui n'a pas de copie gardée. Chargé en premier, avant tous les autres fichiers.
 */
import { readVersion } from "../../shared/app-version.js";
import { getVersionCode } from "../../shared/legacy.js";
import { canRetry, withoutReloadMark, withReloadMark } from "./page-version.js";

const STORAGE_KEY = "tc_fresh";

/** `null` si le stockage est bloqué : sans mémoire du dernier essai, on ne recharge pas. */
function readLastReload() {
  try {
    return Number(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function reloadFreshPage() {
  const now = Date.now();
  const lastReload = readLastReload();
  if (!navigator.onLine || lastReload === null || !canRetry(lastReload, now)) return;
  sessionStorage.setItem(STORAGE_KEY, String(now));
  location.replace(withReloadMark(location.href, now));
}

function isOwnFile(element) {
  const address = element.src || element.href;
  return Boolean(address) && new URL(address, location.href).origin === location.origin;
}

function onLoadError(event) {
  const element = event.target;
  const isAppFile = element instanceof HTMLScriptElement || element instanceof HTMLLinkElement;
  if (isAppFile && isOwnFile(element)) reloadFreshPage();
}

/** La page et le code doivent être de la même version. */
function checkVersion() {
  removeEventListener("error", onLoadError, true);
  const announced = readVersion(document.querySelector("meta[name=app-version]")?.content);
  if (announced && announced !== getVersionCode()) reloadFreshPage();
}

const cleanAddress = withoutReloadMark(location.href);
if (cleanAddress !== location.href) history.replaceState(history.state, "", cleanAddress);
addEventListener("error", onLoadError, true);
addEventListener("DOMContentLoaded", checkVersion);
