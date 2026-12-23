/** Fenêtre « Notes de répétition » : ce qu'on a travaillé, ce qu'il faut revoir. */
import { openDialog } from "../../../shared/dom.js";
import { confirmAction, formatLongDay, saveData } from "../../../shared/legacy.js";
import { getMyPseudo } from "../../../shared/legacy-sharing.js";
import { render } from "../templates.js";
import { listPlayedItems, TO_REVIEW, WORKED } from "./notes.js";

/** Toucher un élément le fait passer d'un état au suivant. */
const NEXT_STATE = { undefined: WORKED, [WORKED]: TO_REVIEW };
const LOOKS = {
  [WORKED]: { className: "sf", mark: "✓ " },
  [TO_REVIEW]: { className: "p", mark: "🔁 " },
};

export function openNotesDialog(band, event, refresh) {
  const states = { ...event.nt?.it };
  const { refs } = render("notes-dialog");
  const close = openDialog(refs.dialog);
  refs.event.textContent = formatLongDay(event.d) + (event.ti ? ` · ${event.ti}` : "");
  refs.worked.value = event.nt?.w || "";
  refs.toReview.value = event.nt?.r || "";
  const items = listPlayedItems(band);
  if (!items.length) refs.itemsHelp.remove();
  refs.items.append(...items.map(createItem));

  refs.close.addEventListener("click", close);
  refs.save.addEventListener("click", () => {
    const worked = refs.worked.value.trim();
    const toReview = refs.toReview.value.trim();
    if (worked || toReview || Object.keys(states).length) {
      const at = new Date().toISOString();
      event.nt = { ...event.nt, it: states, w: worked, r: toReview, by: getMyPseudo() || "", at };
    } else delete event.nt;
    finish();
  });

  if (!event.nt) refs.remove.remove();
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Effacer les notes de cette répétition ?"))) return;
    delete event.nt;
    finish();
  });

  function createItem({ key, label }) {
    const { content, refs: item } = render("played-item");
    const draw = () => {
      const look = LOOKS[states[key]];
      item.button.textContent = (look?.mark || "") + label;
      item.button.classList.toggle("sf", look?.className === "sf");
      item.button.classList.toggle("p", look?.className === "p");
    };
    item.button.addEventListener("click", () => {
      const next = NEXT_STATE[states[key]];
      if (next) states[key] = next;
      else delete states[key];
      draw();
    });
    draw();
    return content;
  }

  function finish() {
    saveData();
    close();
    refresh();
  }
}
