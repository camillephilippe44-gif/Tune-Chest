/** Comptes → Compta : cachets, achats, sommes à régler, virements entre réserves. */
import { openEntryEditor } from "./entry-editor.js";
import { addUp, formatAmount } from "./money.js";
import { createLine, formatRecordDay } from "./parts.js";
import { listActive, sortByDay } from "./records.js";
import { EXPENSE, INCOME, TRANSFER } from "./treasury.js";
import { createMessage, render } from "../templates.js";

const NO_ENTRY =
  "Aucune ligne. Note ici les cachets, les achats du groupe et ce qui reste à régler.";
const ICONS = { [INCOME]: "⬆️", [EXPENSE]: "⬇️", [TRANSFER]: "🔁" };

export function createLedger(band, refresh) {
  const { content, refs } = render("ledger");
  const entries = sortByDay(listActive(band.cpt));
  refs.add.addEventListener("click", () => openEntryEditor(band, null, {}, refresh));
  const waiting = entries.filter(({ ok: isSettled }) => !isSettled);
  const settled = entries.filter(({ ok: isSettled }) => isSettled);
  const sumKind = (kind) => addUp(waiting.filter(({ k }) => k === kind).map(({ c }) => c));
  refs.toReceive.textContent = formatAmount(sumKind(INCOME));
  refs.toPay.textContent = formatAmount(sumKind(EXPENSE));
  const toLine = (entry) => createEntryLine(entry, () => openEntryEditor(band, entry, {}, refresh));
  if (!waiting.length) refs.waitingPart.remove();
  refs.waiting.append(...waiting.map(toLine));
  if (!settled.length) refs.settledTitle.remove();
  refs.settled.append(...settled.map(toLine));
  if (!entries.length) refs.settled.append(createMessage(NO_ENTRY));
  return content;
}

export const createEntryLine = (entry, onOpen) =>
  createLine({
    title: `${ICONS[entry.k]} ${entry.n || "Virement"}`,
    details: [formatRecordDay(entry), entry.w, !entry.ok && "en cours"],
    amount: entry.k === EXPENSE ? -entry.c : entry.c,
    onOpen,
  });
