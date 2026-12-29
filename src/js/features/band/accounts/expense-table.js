/** Frais en tableau : une ligne par date ou par mois, une colonne par musicien, puis le total. */
import { getFirstName } from "../first-names.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { formatMonth, translate } from "../../../bridges/common.js";
import { describeEventType } from "../agenda/events.js";
import { render } from "../templates.js";
import { createGroupItems } from "./expense-group.js";
import { EVENT, listDestinations, MONTH, tabulate, THEME } from "./expense-groups.js";
import { formatShortAmount, getCurrencySymbol } from "./money.js";
import { formatRecordDay } from "./parts.js";

/** `openKeys` : lignes dépliées ; `onToggle` reçoit la clé de la ligne touchée. */
export function createExpenseTable(band, groups, names, { openKeys, toLine, refresh, onToggle }) {
  const { content, refs } = render("expense-table");
  const { rows, totals, total } = tabulate(groups, names);
  refs.corner.textContent = getCurrencySymbol();
  refs.names.append(
    ...names.map((name) => createCell("th", getFirstName(name), { isName: true })),
    createCell("th", translate("Total"), { isTotal: true }),
  );
  refs.rows.append(...rows.flatMap(createRow));
  refs.totals.append(...createAmounts(totals, total));
  return content;

  function createRow({ group, amounts, total: rowTotal }) {
    const { content: line, refs: parts } = render("expense-table-row");
    const { title, place } = describeRow(group);
    const isOpen = openKeys.has(group.key);
    parts.title.textContent = title;
    setTextOrRemove(parts.place, place);
    parts.open.setAttribute("aria-expanded", isOpen);
    parts.row.classList.toggle("is-open", isOpen);
    parts.row.addEventListener("click", () => onToggle(group.key));
    parts.row.append(...createAmounts(amounts, rowTotal));
    return isOpen ? [line, createDetails(group)] : [line];
  }

  function createDetails(group) {
    const { content: details, refs: parts } = render("expense-table-details");
    parts.cell.colSpan = names.length + 2;
    parts.items.append(createGroupItems(band, group, { toLine, refresh }));
    return details;
  }
}

const createAmounts = (amounts, total) => [
  ...amounts.map((amount) => createCell("td", amount === null ? "" : formatShortAmount(amount))),
  createCell("td", formatShortAmount(total), { isTotal: true }),
];

function createCell(tag, text, { isName, isTotal } = {}) {
  const cell = document.createElement(tag);
  cell.textContent = text;
  if (tag === "th") cell.scope = "col";
  if (isName) cell.translate = false;
  cell.classList.toggle("is-total", Boolean(isTotal));
  return cell;
}

/** La date en gras, et dessous le lieu ou le nom. */
function describeRow({ kind, name, day, event, items }) {
  if (kind === MONTH) return { title: day ? formatMonth(day) : translate("Sans date") };
  if (kind === THEME) return { title: translate(name || "Autres frais") };
  if (kind === EVENT) {
    return { title: formatDay(event), place: event.ti || event.lieu || nameType(event) };
  }
  return { title: formatDay({ d: day }), place: listDestinations(items).join(", ") };
}
/** Sans le jour de la semaine : la colonne est étroite. */
const formatDay = (record) => formatRecordDay(record).replace(/^\S+\s/, "");
const nameType = (event) => describeEventType(event).replace(/^\S+\s/, "");
