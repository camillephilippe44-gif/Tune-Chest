/** Recharge l'appli dans sa dernière version : oublie les fichiers gardés sur l'appareil. */
import { isTestVersion } from "../../shared/app-version.js";
import { notify } from "../../bridges/common.js";

/** Caches de la version de test (js/sw.js) ; ceux de l'autre version ne sont pas touchés. */
const TEST_PREFIX = "b-";
const BADGE_CACHE = "tc-badge";

export async function refreshApp() {
  notify("Actualisation…");
  await Promise.all([forgetServiceWorker(), forgetFiles()]);
  location.replace(`${location.pathname}?r=${Date.now()}`);
}

async function forgetServiceWorker() {
  try {
    const address = new URL("./", location.href).href;
    const registrations = await navigator.serviceWorker.getRegistrations();
    const own = registrations.filter(({ scope }) => scope === address);
    await Promise.all(own.map((registration) => registration.unregister()));
  } catch (error) {
    console.warn("Service worker", error);
  }
}

async function forgetFiles() {
  try {
    const names = await caches.keys();
    const own = names.filter(
      (name) => name !== BADGE_CACHE && name.startsWith(TEST_PREFIX) === isTestVersion(),
    );
    await Promise.all(own.map((name) => caches.delete(name)));
  } catch (error) {
    console.warn("Fichiers gardés", error);
  }
}
