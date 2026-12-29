/** Montre ce qui change entre deux versions d'une setlist. */
import { writeFirstNames } from "../first-names.js";
import { describeWho } from "../../../shared/set-presenter.js";
import { describeLongDuration } from "../../../shared/duration/duration.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { formatLongDay } from "../../../bridges/common.js";
import { describeItems } from "../../../bridges/setlists.js";
import { render } from "../templates.js";
import { ADDED, CHANGED, compareFields, compareItems, MOVED, REMOVED, SAME } from "./compare.js";

const FIELD_NAMES = {
  name: "Nom",
  date: "Date",
  lieu: "Lieu",
  nt: "Notes",
  pr: "Présentation",
  prs: "Présentation d’une chanson",
};
const STATUSES = {
  [SAME]: { icon: "", label: "" },
  [ADDED]: { icon: "＋", label: "ajouté" },
  [REMOVED]: { icon: "−", label: "retiré" },
  [MOVED]: { icon: "↕", label: "déplacé" },
  [CHANGED]: { icon: "✏️", label: "modifié" },
};

export function createChanges(before, after) {
  const { content, refs } = render("changes");
  refs.changes.append(
    ...compareFields(before, after).map(createField),
    ...describeChanges(before, after).map(createLine),
  );
  return content;
}

/** Les titres gardent le numéro qu'ils auront ; un titre retiré n'en a plus. */
function describeChanges(before, after) {
  const lines = compareItems(before.items, after.items);
  const numbers = new Map(
    describeItems(after).map((line, index) => [after.items[index], line.num]),
  );
  return lines.map(({ item, status }) => ({
    status,
    number: status === REMOVED ? null : numbers.get(item),
    title: describeItems({ items: [item] })[0].title,
    reminder: status === SAME ? "" : describeReminder(item),
  }));
}

const describeReminder = (item) =>
  [describeWho({ ...item, who: writeFirstNames(item.who) }), item.txt, item.ins]
    .filter(Boolean)
    .join(" / ");

function createLine({ status, number, title, reminder }) {
  const { content, refs } = render("change-line");
  const { icon, label } = STATUSES[status];
  refs.line.classList.add(`is-${status}`);
  refs.icon.textContent = icon || number || "•";
  refs.title.textContent = title;
  setTextOrRemove(refs.reminder, reminder);
  if (label) refs.label.textContent = label;
  else refs.label.remove();
  return content;
}

function createField({ field, before, after }) {
  const { content, refs } = render("change-field");
  const write = (value) => {
    if (value === "") return "—";
    if (field === "pr" || field === "prs") return describeLongDuration(value);
    return field === "date" ? formatLongDay(value) : value;
  };
  refs.field.textContent = FIELD_NAMES[field];
  refs.before.textContent = write(before);
  refs.after.textContent = write(after);
  return content;
}
