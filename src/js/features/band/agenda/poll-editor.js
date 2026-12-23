/** Fenêtre « Sondage de dates » : proposer plusieurs dates aux membres. */
import { openDialog } from "../../../shared/dom.js";
import { notify, saveData, toast } from "../../../shared/legacy.js";
import { createId, getMyPseudo } from "../../../shared/legacy-sharing.js";
import { last } from "../../../shared/lists.js";
import { logActivity, POLL, POLL_CREATED } from "../activity.js";
import { render } from "../templates.js";
import { mountChoice } from "../choice.js";
import { REHEARSAL } from "./events.js";
import { cleanDates, RESIDENCY, suggestNextDate } from "./polls.js";

const MIN_DATES = 2;

export function openPollEditor(band, refresh) {
  const { refs } = render("poll-editor");
  const close = openDialog(refs.dialog);
  const typeChoice = mountChoice(refs.type, REHEARSAL, draw);
  let dates = [{ id: createId(), d: "", h: "", d2: "" }];
  draw();

  refs.close.addEventListener("click", close);
  refs.addDate.addEventListener("click", () => {
    dates.push({ id: createId(), ...suggestNextDate(last(dates)) });
    draw();
  });
  refs.create.addEventListener("click", () => {
    const type = typeChoice.getValue();
    const options = cleanDates(dates, type);
    if (options.length < MIN_DATES) {
      notify("Propose au moins deux dates.");
      return;
    }
    const title = refs.title.value.trim();
    const author = getMyPseudo() || "";
    const poll = { id: createId(), ty: type, o: options, v: {}, by: author };
    band.polls.push({ ...poll, at: new Date().toISOString(), ...(title && { ti: title }) });
    logActivity(band, { action: POLL_CREATED, kind: POLL, name: title });
    saveData();
    close();
    refresh();
    toast("📊 Sondage créé", "Les membres le voient dans l’agenda du groupe.");
  });

  function draw() {
    refs.dates.replaceChildren(...dates.map(createDateRow));
  }

  function createDateRow(date) {
    const { content, refs: row } = render("proposed-date");
    const fields = { d: row.day, h: row.hour, d2: row.lastDay };
    for (const [name, input] of Object.entries(fields)) {
      input.value = date[name];
      input.addEventListener("input", () => (date[name] = input.value));
      input.addEventListener("change", () => (date[name] = input.value));
    }
    if (typeChoice.getValue() !== RESIDENCY) row.period.remove();
    if (dates.length === 1) row.remove.remove();
    row.remove.addEventListener("click", () => {
      dates = dates.filter((other) => other !== date);
      draw();
    });
    return content;
  }
}
