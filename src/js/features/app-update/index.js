/** Version de l'appli : numéro affiché, annonce d'une nouvelle version, bouton « Actualiser ». */
import { VERSION_LABEL } from "../../version.js";
import { provide } from "../../bridges/registry.js";
import { isTestVersion } from "../../shared/app-version.js";
import { getVersionCode } from "../../bridges/common.js";
import { watchNewVersions } from "./banner.js";
import { describeVersion, fetchLatestVersion } from "./latest.js";
import { refreshApp } from "./refresh.js";
import { registerServiceWorker } from "./service-worker.js";

provide({
  // Pour les autres écrans, par js/bridges/common.js et legacy-musicians.js ; tests/smoke.py
  appUpdate: { describeVersion, fetchLatestVersion },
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

function createVersionTag() {
  const tag = document.createElement("small");
  tag.className = "version-tag";
  tag.translate = false;
  tag.textContent = VERSION_LABEL;
  return tag;
}

/** À côté du profil, dans la version de test seulement : elle change souvent. Son numéro dessous. */
const quickRefresh = document.getElementById("quick-refresh");
quickRefresh.hidden = !isTestVersion();
quickRefresh.append(createVersionTag());
quickRefresh.addEventListener("click", refreshApp);

watchNewVersions();
registerServiceWorker();
