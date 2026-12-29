/** Fenêtre « Corbeille du groupe ». */
import { getFirstName } from "./first-names.js";
import { openDialog } from "../../shared/dom.js";
import { formatTimeAgo } from "../../shared/dates.js";
import { confirmAction } from "../../bridges/common.js";
import { deleteFromBin, getItemName, getKindIcon, restoreFromBin } from "./bin.js";
import { createMessage, render } from "./templates.js";

export function openBinDialog(band, onClose) {
  const { refs } = render("bin-dialog");
  const close = openDialog(refs.dialog, onClose);
  refs.close.addEventListener("click", close);
  draw();

  function draw() {
    const rows = (band.bin || []).map(createRow).reverse();
    refs.items.replaceChildren(...(rows.length ? rows : [createMessage("La corbeille est vide.")]));
  }

  function createRow(entry) {
    const { content, refs: row } = render("bin-item");
    const name = getItemName(band, entry);
    row.name.textContent = `${getKindIcon(entry.k)} ${name}`;
    row.author.textContent = getFirstName(entry.by) || "?";
    row.date.textContent = formatTimeAgo(entry.at);
    row.restore.addEventListener("click", () => {
      restoreFromBin(band, entry.id);
      draw();
    });
    row.remove.addEventListener("click", async () => {
      const question =
        `Supprimer « ${name} » pour de bon, pour tout le groupe ? ` +
        "Ça ne pourra plus être restauré.";
      if (!(await confirmAction(question))) return;
      deleteFromBin(band, entry);
      draw();
    });
    return content;
  }
}
