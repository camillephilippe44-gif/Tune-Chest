/** Recharge l'appli dans sa dernière version : oublie les fichiers gardés sur l'appareil. */
import { isOwnCache, readAppPath } from "../../shared/apps.js";
import { notify } from "../../bridges/common.js";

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

/** Seulement ceux de cette appli (src/sw.js). */
async function forgetFiles() {
  try {
    const names = await caches.keys();
    const own = names.filter((name) => isOwnCache(name, readAppPath(location.pathname)));
    await Promise.all(own.map((name) => caches.delete(name)));
  } catch (error) {
    console.warn("Fichiers gardés", error);
  }
}
