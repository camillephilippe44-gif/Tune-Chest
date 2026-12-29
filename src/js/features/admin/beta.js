/** Version de test (adresse en /beta/) : repère à l'écran, et passage d'une version à l'autre. */
import { isTestVersion } from "../../shared/app-version.js";
import { getVersionLabel, isAdministrator } from "../../bridges/common.js";
import { render } from "./templates.js";

/** « 6.9 β31 » : la version de test se reconnaît toujours à son β. */
export function getFullVersionLabel() {
  const label = getVersionLabel();
  return isTestVersion() && !label.includes("β") ? `${label} β` : label;
}

export function markBeta() {
  if (!isTestVersion()) return;
  document.title = "ReelMate β";
  document.body.append(render("beta-badge").content);
}

/** Lien vers l'autre version, dans les réglages. Seul l'administrateur peut aller vers le test. */
export function drawVersionLink() {
  const container = document.getElementById("betabox");
  container.replaceChildren();
  if (isTestVersion()) container.append(render("public-version").content);
  else if (isAdministrator()) container.append(render("beta-version").content);
}
