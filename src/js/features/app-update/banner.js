/** Annonce qu'une version plus récente est publiée. */
import { loadTemplates } from "../../shared/dom.js";
import { getVersionCode } from "../../bridges/common.js";
import { describeVersion, fetchLatestVersion } from "./latest.js";
import { refreshApp } from "./refresh.js";
import html from "./banner.html";

const FIRST_CHECK_MS = 4000;
const MIN_DELAY_MS = 60000;

const render = loadTemplates(html);
let lastCheck = 0;

export function watchNewVersions() {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkVersion();
  });
  setTimeout(checkVersion, FIRST_CHECK_MS);
}

async function checkVersion() {
  if (Date.now() - lastCheck < MIN_DELAY_MS) return;
  lastCheck = Date.now();
  updateServiceWorker();
  const latest = await fetchLatestVersion();
  if (!latest || latest === getVersionCode()) return;
  if (!document.querySelector(".update-banner")) showBanner(latest);
}

async function updateServiceWorker() {
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.update();
  } catch (error) {
    console.warn("Service worker", error);
  }
}

function showBanner(latest) {
  const { refs } = render("update-banner");
  refs.text.textContent = `✨ Nouvelle version disponible (${describeVersion(latest)})`;
  refs.refresh.addEventListener("click", refreshApp);
  refs.close.addEventListener("click", () => refs.banner.remove());
  document.body.append(refs.banner);
}
