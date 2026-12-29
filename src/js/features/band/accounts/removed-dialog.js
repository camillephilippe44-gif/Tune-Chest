/** Fenêtre des lignes retirées des comptes : rien n'est effacé, chacun peut les remettre. */
import { getFirstName } from "../first-names.js";
import { openDialog } from "../../../shared/dom.js";
import { formatTimeAgo } from "../../../shared/dates.js";
import { confirmAction, saveData } from "../../../bridges/common.js";
import { createMessage, render } from "../templates.js";
import { formatAmount } from "./money.js";
import { isActive, restoreRecord } from "./records.js";
import { cancelReset, isReset, listResets } from "./reset.js";
import { HAS_TREASURY } from "./shown-parts.js";
import { sumSale } from "./treasury.js";

/** Listes des comptes : nom enregistré, symbole, et comment lire la somme. */
const TREASURY_LISTS = [
  { name: "vnt", icon: "💿", getAmount: sumSale },
  { name: "prd", icon: "📦", getAmount: () => null },
  { name: "cpt", icon: "📒" },
  { name: "res", icon: "👛" },
];
export const ACCOUNT_LISTS = [{ name: "fr", icon: "🚗" }, ...(HAS_TREASURY ? TREASURY_LISTS : [])];

/** Bouton « Lignes retirées », seulement s'il y en a : rend une liste vide ou d'un élément. */
export function mountRemovedButton(band, lists, onClose) {
  const count = listRemoved(band, lists).length + listShownResets(band, lists).length;
  if (!count) return [];
  const { content, refs } = render("removed-button");
  refs.open.textContent = `🗑 Lignes retirées (${count})`;
  refs.open.addEventListener("click", () => openRemovedDialog(band, lists, onClose));
  return [content];
}

/** Une remise à zéro ne concerne que les comptes. */
const listShownResets = (band, lists) => (lists === ACCOUNT_LISTS ? listResets(band) : []);
const listRemoved = (band, lists) =>
  lists.flatMap((list) =>
    band[list.name]
      .filter((record) => !isActive(record) && !isReset(record))
      .map((record) => ({ ...list, record })),
  );

function openRemovedDialog(band, lists, onClose) {
  const { refs } = render("removed-dialog");
  const close = openDialog(refs.dialog, onClose);
  refs.close.addEventListener("click", close);
  draw();

  function draw() {
    const removed = listRemoved(band, lists);
    removed.sort((a, b) => b.record.x.at.localeCompare(a.record.x.at));
    const rows = [...listShownResets(band, lists).map(createResetRow), ...removed.map(createRow)];
    refs.items.replaceChildren(...(rows.length ? rows : [createMessage("Aucune ligne retirée.")]));
  }

  /** Une remise à zéro se remet d'un seul geste. */
  function createResetRow(reset) {
    const { content, refs: row } = render("removed-line");
    row.name.textContent = `🧹 Remise à zéro · ${reset.records.length} lignes`;
    row.author.textContent = getFirstName(reset.by) || "?";
    row.date.textContent = formatTimeAgo(reset.at);
    row.restore.addEventListener("click", async () => {
      const question =
        "Remettre tous les anciens comptes ? Ils s’ajouteront aux lignes notées depuis.";
      if (!(await confirmAction(question))) return;
      cancelReset(reset);
      saveData();
      draw();
    });
    return content;
  }

  function createRow({ icon, record, getAmount = ({ c }) => c }) {
    const { content, refs: row } = render("removed-line");
    const amount = getAmount(record);
    const name = record.n || record.to?.n || "?";
    row.name.textContent = `${icon} ${name}${amount == null ? "" : ` · ${formatAmount(amount)}`}`;
    row.author.textContent = getFirstName(record.x.by) || "?";
    row.date.textContent = formatTimeAgo(record.x.at);
    row.restore.addEventListener("click", () => {
      restoreRecord(record);
      saveData();
      draw();
    });
    return content;
  }
}
