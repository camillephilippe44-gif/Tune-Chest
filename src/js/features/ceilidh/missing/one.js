/** « ＋ » d'un titre sans partition : l'écouter et l'ajouter, le remplacer, ou écrire sa partition. */
import { openDialog } from "../../../shared/dom.js";
import { displayTitle, findTune, stopPlayback, toast } from "../../../bridges/common.js";
import { createDatabaseDownload, hasTuneDatabase } from "../../../bridges/sets.js";
import { writeNewTune } from "../../../bridges/search.js";
import { listMissing } from "../model/missing-tunes.js";
import { listPrograms } from "../model/programs.js";
import { render } from "../templates.js";
import { addOneTune, placeTune } from "./add-known.js";
import { createRow } from "./row.js";
import { findCandidates } from "./search.js";
import { findVersion } from "../tune-version.js";

/** `onReplace` ouvre le choix d'un de mes morceaux, pour cette figure seulement. */
export function openMissingOne(item, { onReplace, onClose }) {
  const line = listMissing(listPrograms(), findTune).find(({ items }) => items.includes(item));
  if (!line) {
    onReplace();
    return;
  }
  const { refs } = render("missing-one");
  const close = openDialog(refs.dialog, () => {
    stopPlayback();
    onClose();
  });
  refs.close.addEventListener("click", close);
  refs.title.textContent = displayTitle(line.title);
  refs.count.textContent = `Ajouté ou écrit, il prend sa place partout où il est noté (${line.items.length})`;
  refs.replace.addEventListener("click", () => {
    close();
    onReplace();
  });
  refs.versions.addEventListener("click", () => {
    close();
    findVersion(line, onClose);
  });
  refs.write.addEventListener("click", () => {
    close();
    const { id, title, rhythm, key } = line;
    writeNewTune({ title: displayTitle(title), rhythm, key }, (tune) => {
      placeTune(id, tune);
      onClose();
    });
  });
  start();

  async function start() {
    if (await hasTuneDatabase()) search();
    else refs.found.replaceChildren(createDatabaseDownload(search));
  }

  async function search() {
    const { row, show } = createRow(line, () => {}, add);
    refs.found.replaceChildren(row);
    show(await findCandidates(line));
  }

  function add(record) {
    if (!addOneTune(line.id, record)) return;
    close();
    toast("Morceau ajouté", "Dans Mes morceaux et dans les programmes");
  }
}
