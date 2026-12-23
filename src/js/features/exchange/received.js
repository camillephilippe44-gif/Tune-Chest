/** Morceaux et suites reçus : proposer de les ajouter au catalogue. */
import { importReceivedCatalogue } from "../../shared/legacy-messages.js";
import { confirmAction, notify } from "../../shared/legacy.js";

export const isCatalogue = (content) =>
  content?.app === "tune-chest" && Array.isArray(content.tunes);

/** « 3 morceaux et 1 suite » */
export function countContent({ tunes, sets = [] }) {
  const tuneCount = `${tunes.length} morceau${tunes.length > 1 ? "x" : ""}`;
  if (!sets.length) return tuneCount;
  return `${tuneCount} et ${sets.length} suite${sets.length > 1 ? "s" : ""}`;
}

export async function offerImport(content) {
  if (!isCatalogue(content)) {
    notify("Données non reconnues.");
    return;
  }
  const question = `Reçu : ${countContent(content)}. Les ajouter à ton catalogue ?`;
  if (await confirmAction(question)) importReceivedCatalogue(content);
}
