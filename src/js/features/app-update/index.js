/** Version de l'appli : numéro affiché, annonce d'une nouvelle version, bouton « Actualiser ». */
import { isTestVersion } from "../../shared/app-version.js";
import { exposeToLegacy, getVersionCode } from "../../shared/legacy.js";
import { watchNewVersions } from "./banner.js";
import { describeVersion, fetchLatestVersion } from "./latest.js";
import { refreshApp } from "./refresh.js";
import { registerServiceWorker } from "./service-worker.js";

exposeToLegacy({
  // Pour les autres écrans, par js/shared/legacy.js et legacy-musicians.js ; tests/smoke.py
  AppUpdate: { describeVersion, fetchLatestVersion },
});

/** Dans les réglages : version installée, et la dernière publiée. */
async function showVersion() {
  const row = document.getElementById("verl");
  const installed = describeVersion(getVersionCode());
  row.textContent = `Version installée : ${installed}`;
  if (isTestVersion()) row.append(" (version de test)");
  const code = await fetchLatestVersion();
  if (!code) return;
  const latest = describeVersion(code);
  row.textContent =
    code === getVersionCode()
      ? `Version installée : ${installed} · dernière : ${latest}`
      : `Version installée : ${installed} · dernière : ${latest} → touche Actualiser`;
}

document.getElementById("gear").addEventListener("click", showVersion);
document.getElementById("refapp").addEventListener("click", refreshApp);
watchNewVersions();
registerServiceWorker();
