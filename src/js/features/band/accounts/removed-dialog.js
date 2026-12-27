/** Fenêtre des lignes retirées des comptes : rien n'est effacé, chacun peut les remettre. */
import { openDialog } from "../../../shared/dom.js";
import { formatTimeAgo } from "../../../shared/dates.js";
import { saveData } from "../../../bridges/common.js";
import { createMessage, render } from "../templates.js";
import { formatAmount } from "./money.js";
import { isActive, restoreRecord } from "./records.js";
import { sumSale } from "./treasury.js";

/** Listes des comptes : nom enregistré, symbole, et comment lire la somme. */
export const ACCOUNT_LISTS = [
  { name: "fr", icon: "🚗" },
  { name: "vnt", icon: "💿", getAmount: sumSale },
  { name: "prd", icon: "📦", getAmount: () => null },
  { name: "cpt", icon: "📒" },
  { name: "res", icon: "👛" },
];

/** Bouton « Lignes retirées », seulement s'il y en a : rend une liste vide ou d'un élément. */
export function mountRemovedButton(band, lists, onClose) {
  const count = listRemoved(band, lists).length;
  if (!count) return [];
  const { content, refs } = render("removed-button");
  refs.open.textContent = `🗑 Lignes retirées (${count})`;
  refs.open.addEventListener("click", () => openRemovedDialog(band, lists, onClose));
  return [content];
}

const listRemoved = (band, lists) =>
  lists.flatMap((list) =>
    band[list.name].filter((record) => !isActive(record)).map((record) => ({ ...list, record })),
  );

function openRemovedDialog(band, lists, onClose) {
  const { refs } = render("removed-dialog");
  const close = openDialog(refs.dialog, onClose);
  refs.close.addEventListener("click", close);
  draw();

  function draw() {
    const removed = listRemoved(band, lists);
    removed.sort((a, b) => b.record.x.at.localeCompare(a.record.x.at));
    const rows = removed.map(createRow);
    refs.items.replaceChildren(...(rows.length ? rows : [createMessage("Aucune ligne retirée.")]));
  }

  function createRow({ icon, record, getAmount = ({ c }) => c }) {
    const { content, refs: row } = render("removed-line");
    const amount = getAmount(record);
    const name = record.n || record.to?.n || "?";
    row.name.textContent = `${icon} ${name}${amount == null ? "" : ` · ${formatAmount(amount)}`}`;
    row.author.textContent = record.x.by || "?";
    row.date.textContent = formatTimeAgo(record.x.at);
    row.restore.addEventListener("click", () => {
      restoreRecord(record);
      saveData();
      draw();
    });
    return content;
  }
}
