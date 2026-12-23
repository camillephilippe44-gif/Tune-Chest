/** Réglages de l'import d'un disque entier, puis son compte rendu. */
import { toast } from "../../../bridges/common.js";
import { createMessage, plural } from "../messages.js";
import { render } from "../templates.js";
import { groupTracks } from "./albums.js";
import { importDisc } from "./import-disc.js";

export function createImportForm(album, sessionTunes) {
  const { form, ...refs } = render("disc-import").refs;
  const setCount = [...groupTracks(album.tracks).values()].filter(
    ({ length }) => length > 1,
  ).length;
  refs.title.textContent = `📥 Importer « ${album.title || "?"} »`;
  refs.sets.checked = setCount > 0;
  refs.setCount.textContent = `(${setCount})`;
  refs.cancel.addEventListener("click", () => form.remove());
  refs.import.addEventListener("click", () => {
    const options = { withSets: refs.sets.checked, isToLearn: refs.isToLearn.checked };
    const report = importDisc(album, sessionTunes, options);
    form.replaceWith(createMessage(...describeReport(report)));
    const sets = report.sets ? ` · ${report.sets} suites` : "";
    toast("📥 Disque importé", `${report.added} morceaux${sets}`);
  });
  return form;
}

/** Rend les parties de la phrase. */
function describeReport({ added, known, sets, missing }) {
  const parts = [`✅ ${added} ${plural("morceau", added)} ${plural("ajouté", added)}`];
  if (known) parts.push(` · ${known} déjà dans ta collection`);
  if (sets) parts.push(` · ${sets} ${plural("suite", sets)} ${plural("créée", sets)}`);
  if (missing) parts.push(` · ${missing} ${plural("piste", missing)} sans partition (chansons…)`);
  return [...parts, "."];
}
