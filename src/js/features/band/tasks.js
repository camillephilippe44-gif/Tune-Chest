/** Tâches du groupe : `{ id, tx: texte, who: pour qui, d: échéance, by, ok: faite, okb: par qui }`. */
import { getFirstName } from "./first-names.js";
import { addOptions, setTextOrRemove } from "../../shared/dom.js";
import { confirmAction, formatLongDay, saveData } from "../../bridges/common.js";
import { createId, getMyPseudo } from "../../bridges/sharing.js";
import { createChecklistsCard } from "./checklists/checklists-card.js";
import { listPseudos } from "./members.js";
import { updateView, view } from "./store.js";
import { createMessage, render } from "./templates.js";

export function createTasks(band, refresh) {
  const { content, refs } = render("tasks");
  const pseudo = getMyPseudo();
  addOptions(
    refs.person,
    listPseudos(band).map((name) => ({ value: name, label: getFirstName(name) })),
  );
  refs.add.addEventListener("click", add);
  refs.text.addEventListener("keydown", (event) => {
    if (event.key === "Enter") add();
  });
  if (!pseudo) refs.onlyMine.remove();
  refs.isOnlyMine.checked = Boolean(view.mine);
  refs.isOnlyMine.addEventListener("change", () => {
    updateView({ mine: refs.isOnlyMine.checked ? 1 : 0 });
    refresh();
  });

  const tasks = band.todo.filter(({ who }) => !view.mine || !pseudo || !who || who === pseudo);
  const toDo = tasks.filter(({ ok }) => !ok);
  const done = tasks.filter(({ ok }) => ok);
  refs.toDo.append(
    ...(toDo.length ? toDo.map(createTask) : [createMessage("Aucune tâche à faire.")]),
  );
  if (done.length) refs.doneTitle.textContent = `Faites (${done.length})`;
  else refs.doneTitle.remove();
  refs.done.append(...done.map(createTask));
  refs.checklists.replaceWith(createChecklistsCard(band, refresh));
  return content;

  function add() {
    const text = refs.text.value.trim();
    if (!text) {
      refs.text.focus();
      return;
    }
    const task = { id: createId(), tx: text };
    if (refs.person.value) task.who = refs.person.value;
    if (refs.day.value) task.d = refs.day.value;
    if (pseudo) task.by = pseudo;
    band.todo.push(task);
    saveData();
    refresh();
    document.querySelector(".task-text")?.focus();
  }

  function createTask(task) {
    const { content: row, refs: parts } = render("task");
    parts.row.classList.toggle("is-done", Boolean(task.ok));
    parts.text.textContent = task.tx;
    parts.isDone.checked = Boolean(task.ok);
    parts.isDone.addEventListener("change", () => {
      delete task.okb;
      if (parts.isDone.checked) {
        task.ok = 1;
        if (pseudo) task.okb = pseudo;
      } else delete task.ok;
      saveData();
      refresh();
    });
    setTextOrRemove(parts.person, getFirstName(task.who));
    parts.details.append(describeTask(task));
    parts.remove.addEventListener("click", async () => {
      if (!(await confirmAction("Supprimer cette tâche ?"))) return;
      band.todo = band.todo.filter(({ id }) => id !== task.id);
      saveData();
      refresh();
    });
    return row;
  }
}

function describeTask({ who, d: day, by: author, ok: isDone, okb }) {
  const doer = getFirstName(okb);
  const details = [
    who ? "" : "Tout le monde",
    day && `avant le ${formatLongDay(day)}`,
    author && `par ${getFirstName(author)}`,
    isDone && doer && `fait par ${doer}`,
  ];
  // Le prénom est écrit à part : la suite commence quand même par un point de séparation.
  return details.filter((detail, index) => detail || (who && !index)).join(" · ");
}
