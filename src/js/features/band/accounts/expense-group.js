/** Un groupe de frais à déplier : son nom, ce que chacun a payé et le total. */
import { getFirstName } from "../first-names.js";
import { formatMonth, translate } from "../../../bridges/common.js";
import { render } from "../templates.js";
import { DAY, EVENT, listDestinations, MONTH, MUSICIAN, THEME } from "./expense-groups.js";
import { openLinkDialog } from "./link-dialog.js";
import { formatAmount } from "./money.js";
import { describeLink, formatRecordDay } from "./parts.js";

export function createExpenseGroup(band, group, { isOpen, toLine, refresh, onToggle }) {
  const { content, refs } = render("expense-group");
  refs.title.textContent = describeGroup(group);
  refs.shares.textContent = describeShares(group);
  refs.total.textContent = formatAmount(group.total);
  refs.total.classList.toggle("is-negative", group.total < 0);
  refs.header.classList.toggle("open", isOpen);
  refs.header.setAttribute("aria-expanded", isOpen);
  refs.header.addEventListener("click", onToggle);
  if (!isOpen) {
    refs.items.remove();
    return content;
  }
  refs.items.replaceWith(createGroupItems(band, group, { toLine, refresh }));
  return content;
}

/** Frais d'un groupe déplié, et de quoi les relier d'un coup à une date. */
export function createGroupItems(band, group, { toLine, refresh }) {
  const { refs } = render("expense-group");
  const canLink = group.kind === DAY || (group.kind === THEME && !group.name);
  if (!canLink) refs.link.remove();
  refs.link.addEventListener("click", () => openLinkDialog(band, group.items, refresh));
  // Dans un concert, les frais d'un même musicien se suivent.
  const items = [...group.items];
  if (group.kind === EVENT || group.kind === DAY) items.sort((a, b) => a.w.localeCompare(b.w));
  refs.items.prepend(...items.map(toLine));
  return refs.items;
}

function describeGroup(group) {
  const { kind, name, day, items } = group;
  if (kind === MUSICIAN) return `👤 ${getFirstName(name)}`;
  if (kind === MONTH) return day ? formatMonth(day) : translate("Sans date");
  if (kind !== DAY) return describeLink(group);
  const places = listDestinations(items).join(", ");
  return ["🚗", [formatRecordDay({ d: day }), places].filter(Boolean).join(" · ")].join(" ");
}

function describeShares({ kind, items, shares }) {
  if (kind === MUSICIAN) return `${items.length} frais`;
  return shares
    .map(({ n: name, c: amount }) => `${getFirstName(name)} ${formatAmount(amount)}`)
    .join(" · ");
}
