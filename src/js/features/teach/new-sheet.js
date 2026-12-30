/** Fenêtre « Nouvelle fiche » : un élève, ou un atelier de plusieurs élèves. */
import { openDialog } from "../../shared/dom.js";
import { notify } from "../../bridges/common.js";
import { addSheet } from "./store.js";
import { render } from "./templates.js";

const STUDENT = "student";
const WORKSHOP = "workshop";
const REMINDERS = {
  [STUDENT]: "Écris le nom de l’élève.",
  [WORKSHOP]: "Écris le nom de l’atelier (ex. Atelier débutants du mardi).",
};

export function openNewSheet(refresh) {
  const { refs } = render("new-sheet");
  const close = openDialog(refs.dialog);
  let kind = STUDENT;

  for (const button of refs.kind.children) {
    button.addEventListener("click", () => {
      kind = button.dataset.choice;
      showKind();
    });
  }
  refs.cancel.addEventListener("click", close);
  refs.create.addEventListener("click", create);
  refs.name.addEventListener("keydown", (event) => {
    if (event.key === "Enter") create();
  });
  showKind();
  refs.name.focus();

  function showKind() {
    for (const button of refs.kind.children) {
      const isOn = button.dataset.choice === kind;
      button.classList.toggle("on", isOn);
      button.setAttribute("aria-pressed", String(isOn));
    }
    refs.workshopNote.hidden = kind !== WORKSHOP;
  }

  function create() {
    const name = refs.name.value.trim();
    if (!name) {
      notify(REMINDERS[kind]);
      refs.name.focus();
      return;
    }
    addSheet(name, kind === WORKSHOP);
    close();
    refresh();
  }
}
