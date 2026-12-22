/** Version de test (adresse en /beta/) : repère à l'écran, et passage d'une version à l'autre. */
import { getVersionLabel, isAdministrator } from "../../shared/legacy.js";
import { render } from "./templates.js";

const BETA_THEME_COLOR = "#4a2a73";

export const IS_BETA = /\/beta\/(index\.html)?$/.test(location.pathname);

/** « 6.9 β31 » : la version de test se reconnaît toujours à son β. */
export function getFullVersionLabel() {
  const label = getVersionLabel();
  return IS_BETA && !label.includes("β") ? `${label} β` : label;
}

export function markBeta() {
  if (!IS_BETA) return;
  document.title = "ReelMate β";
  document.body.append(render("beta-badge").content);
  document.querySelector('meta[name="theme-color"]').content = BETA_THEME_COLOR;
}

/** Lien vers l'autre version, dans les réglages. Seul l'administrateur peut aller vers le test. */
export function drawVersionLink() {
  const container = document.getElementById("betabox");
  container.replaceChildren();
  if (IS_BETA) container.append(render("public-version").content);
  else if (isAdministrator()) container.append(render("beta-version").content);
}
