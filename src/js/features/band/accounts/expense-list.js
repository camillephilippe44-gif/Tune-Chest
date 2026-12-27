/** Liste des frais : filtres, regroupement par concert, par musicien ou par mois. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { formatMonth } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { updateView, view } from "../store.js";
import { createMessage, render } from "../templates.js";
import { openExpenseEditor } from "./expense-editor.js";
import { countFilters, filterExpenses, listPeriods, NO_FILTER } from "./expense-filters.js";
import { createExpenseGroup } from "./expense-group.js";
import { BY_EVENT, createLinkReader, groupExpenses, NO_GROUP } from "./expense-groups.js";
import { createExpenseLine } from "./expense-line.js";
import { formatAmount, addUp } from "./money.js";
import { describeLink } from "./parts.js";
import { listActive, sortByDay } from "./records.js";

const FIELDS = ["who", "kind", "link", "period", "status", "text"];
const NOTHING_FOUND = "Aucun frais avec ces filtres.";

/** Gardés tant que l'appli est ouverte, pour un groupe de musiciens à la fois. */
const state = { bandName: "", filters: { ...NO_FILTER }, isPanelOpen: false, openKeys: new Set() };

export function createExpenseList(band, refresh) {
  const { content, refs } = render("expense-list");
  if (state.bandName !== band.name) {
    Object.assign(state, { bandName: band.name, filters: { ...NO_FILTER } });
    state.openKeys.clear();
  }
  const all = sortByDay(listActive(band.fr));
  const readLink = createLinkReader(band, all);
  let groups = [];
  fillChoices(refs, all);
  mountFilters();
  refs.toggleAll.addEventListener("click", toggleAll);
  draw();
  return content;

  function mountFilters() {
    for (const name of FIELDS) {
      const field = refs[name];
      if (name === "text") field.value = state.filters.text;
      else selectValue(field, state.filters[name]);
      field.addEventListener(name === "text" ? "input" : "change", () => {
        state.filters[name] = field.value;
        draw();
      });
    }
    selectValue(refs.grouping, view.eg || BY_EVENT);
    refs.grouping.addEventListener("change", () => {
      updateView({ eg: refs.grouping.value });
      draw();
    });
    refs.showFilters.addEventListener("click", () => {
      state.isPanelOpen = !state.isPanelOpen;
      draw();
    });
    refs.clear.addEventListener("click", () => {
      state.filters = { ...NO_FILTER };
      for (const name of FIELDS) refs[name].value = "";
      draw();
    });
  }

  function draw() {
    const { filters, isPanelOpen } = state;
    const filterCount = countFilters(filters);
    refs.panel.hidden = !isPanelOpen;
    refs.showFilters.setAttribute("aria-expanded", isPanelOpen);
    refs.showFilters.classList.toggle("on", filterCount > 0);
    refs.filterCount.textContent = `${filterCount || ""} ${isPanelOpen ? "▴" : "▾"}`;
    refs.clear.hidden = !filterCount;

    const expenses = filterExpenses(all, filters, readLink);
    const total = formatAmount(addUp(expenses.map(({ c }) => c)));
    refs.count.textContent = `${expenses.length} frais · ${total}`;
    const isFlat = refs.grouping.value === NO_GROUP;
    groups = isFlat ? [] : groupExpenses(expenses, refs.grouping.value, readLink);
    refs.toggleAll.hidden = groups.length < 2;
    refs.toggleAll.textContent = isAllOpen() ? "Tout replier" : "Tout déplier";
    const items = isFlat ? expenses.map(toLine) : groups.map(toGroup);
    refs.list.replaceChildren(...(items.length ? items : [createMessage(NOTHING_FOUND)]));
  }

  function toLine(expense) {
    const purpose = readLink(expense);
    // Dans un groupe par concert, l'en-tête le dit déjà.
    const isObvious = refs.grouping.value === BY_EVENT || !(purpose.event || purpose.name);
    const link = isObvious ? "" : describeLink(purpose);
    return createExpenseLine(expense, () => openExpenseEditor(band, expense, {}, refresh), link);
  }

  function toGroup(group) {
    const isOpen = state.openKeys.has(group.key);
    return createExpenseGroup(band, group, { isOpen, toLine, refresh, onToggle });
    function onToggle() {
      if (isOpen) state.openKeys.delete(group.key);
      else state.openKeys.add(group.key);
      draw();
    }
  }

  function isAllOpen() {
    return groups.every(({ key }) => state.openKeys.has(key));
  }
  function toggleAll() {
    const mustClose = isAllOpen();
    for (const { key } of groups) {
      if (mustClose) state.openKeys.delete(key);
      else state.openKeys.add(key);
    }
    draw();
  }
}

/** Musiciens et périodes où il y a des frais ; mes frais d'abord. */
function fillChoices(refs, expenses) {
  const me = getMyPseudo();
  const names = [...new Set(expenses.map(({ w }) => w))].sort((a, b) => a.localeCompare(b));
  const others = names.filter((name) => name !== me);
  if (names.includes(me)) addOptions(refs.who, [{ value: me, label: "Mes frais" }]);
  addOptions(
    refs.who,
    others.map((name) => ({ value: name, label: name })),
  );
  const { years, months } = listPeriods(expenses);
  addOptions(refs.period, [
    ...years.map((year) => ({ value: year, label: year })),
    ...months.map((month) => ({ value: month, label: formatMonth(`${month}-01`) })),
  ]);
}
