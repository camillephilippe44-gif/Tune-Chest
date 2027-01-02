/** Fenêtre « Sondage de dates » : proposer plusieurs dates aux membres. */
import { openDialog } from "../../../shared/dom.js";
import { notify, saveData, toast } from "../../../bridges/common.js";
import { createId, getMyPseudo } from "../../../bridges/sharing.js";
import { logActivity, POLL, POLL_CREATED } from "../activity.js";
import { render } from "../templates.js";
import { mountChoice } from "../../../shared/choice.js";
import { REHEARSAL } from "./events.js";
import { cleanDates, RESIDENCY } from "./polls.js";
import { mountProposedDates } from "./proposed-dates.js";

const MIN_DATES = 2;

export function openPollEditor(band, refresh) {
  const { refs } = render("poll-editor");
  const close = openDialog(refs.dialog);
  const typeChoice = mountChoice(refs.type, REHEARSAL, () => proposed.draw());
  const proposed = mountProposedDates(refs.dates, refs.addDate, {
    hasPeriod: () => typeChoice.getValue() === RESIDENCY,
  });

  refs.close.addEventListener("click", close);
  refs.create.addEventListener("click", () => {
    const type = typeChoice.getValue();
    const options = cleanDates(proposed.getDates(), type);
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
}
