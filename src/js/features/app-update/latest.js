/** Dernière version publiée, lue sur le site. */
import { readLabel, readVersion } from "../../shared/app-version.js";
import { getInstalledLabels, getVersionCode } from "../../bridges/common.js";
import { getVersionLabel, isNewer } from "./version-label.js";

/** Code → numéro affiché de la dernière version vue sur le site. */
const seen = {};

/**
 * Code de la dernière version publiée ; vide hors ligne. Pendant une dizaine de minutes après une
 * publication, le site peut encore donner l'ancienne page : la dernière est alors celle installée.
 */
export async function fetchLatestVersion() {
  try {
    const answer = await fetch(`index.html?c=${Date.now()}`, { cache: "no-store" });
    const page = await answer.text();
    const code = readVersion(page);
    if (code) seen[code] = readLabel(page);
    return code && !isNewer(code, getVersionCode()) ? getVersionCode() : code;
  } catch {
    return "";
  }
}

export const describeVersion = (code) =>
  getVersionLabel(code, { ...seen, ...getInstalledLabels() });
