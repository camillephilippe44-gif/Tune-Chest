/** Carte d'une répétition ou d'un concert : date, lieu, qui vient, notes de répétition. */
import { getFirstName } from "../first-names.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { formatLongDay, openBandSetlist, saveData, translate } from "../../../bridges/common.js";
import { listConcertDetails } from "../../../core/concerts.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { openEventAccounts } from "../accounts/event-accounts.js";
import { formatAmount } from "../accounts/money.js";
import { HAS_TREASURY } from "../accounts/shown-parts.js";
import { summarizeEvent } from "../accounts/treasury.js";
import { openChecklist } from "../checklists/checklist-dialog.js";
import { describeProgress, listEventChecklists } from "../checklists/checklists.js";
import { createBandSource } from "../checklists/sources.js";
import { showEventContact } from "../contacts/event-contact.js";
import { openSendSheet } from "../contacts/send-sheet.js";
import { getBands } from "../store.js";
import { showCalls } from "../substitutes/call-line.js";
import { describeEventTarget, findTarget } from "../substitutes/substitutes.js";
import { render } from "../templates.js";
import { openEventEditor } from "./event-editor.js";
import { answerEvent, CONCERT, describeEventType, getCurrentDay, listAnswers } from "./events.js";
import { addToPhoneCalendar } from "./phone-calendar.js";
import { describeNotes, TO_REVIEW, WORKED } from "./notes.js";
import { openNotesDialog } from "./notes-dialog.js";

export function createEventCard(band, event, refresh) {
  const { content, refs } = render("event");
  refs.card.classList.toggle("is-concert", event.ty === CONCERT);
  refs.type.textContent = describeEventType(event);
  if (event.ti) refs.type.after(` · ${event.ti}`);
  refs.date.textContent = `📅 ${formatLongDay(event.d)}${event.h ? ` · ${event.h}` : ""}`;
  setTextOrRemove(refs.place, event.lieu && `📍 ${event.lieu}`);
  setTextOrRemove(refs.address, event.adr);
  setTextOrRemove(refs.schedule, listConcertDetails(event, translate).join("\n"));
  setTextOrRemove(refs.info, event.info);
  setTextOrRemove(refs.answers, describeAnswers(event));
  if (event.rem) refs.substitutes.textContent = event.rem;
  else refs.substitutesLine.remove();

  if (event.d < getCurrentDay()) {
    refs.callLine.remove();
    refs.callButton.remove();
  } else {
    const getTarget = () => findTarget(band, event.id) || describeEventTarget(event);
    showCalls(refs, band, getTarget, refresh);
  }

  if (event.d > getCurrentDay() && !event.nt) refs.editNotes.remove();
  refs.editNotes.classList.toggle("sgok", Boolean(event.nt));
  refs.editNotes.addEventListener("click", () => openNotesDialog(band, event, refresh));
  refs.edit.addEventListener("click", () => openEventEditor(band, event, event.ty, refresh));
  if (event.d < getCurrentDay()) refs.addToCalendar.remove();
  refs.addToCalendar.addEventListener("click", () => addToPhoneCalendar(band, event));
  showEventContact(refs, band, event);
  if (event.ty !== CONCERT) refs.sendSheet.remove();
  refs.sendSheet.addEventListener("click", () => openSendSheet(band, event, refresh));
  showAmount(refs.accounts, summarizeEvent(band, event.id));
  refs.accounts.addEventListener("click", () => openEventAccounts(band, event, refresh));
  showSetlists(refs, band, event, refresh);
  showNotes(refs, band, event.nt);
  mountAnswers(refs, content, event, refresh);
  return content;
}

/** Total des frais de la date, ou son bilan si la compta est montrée. */
function showAmount(button, { count, rest, expenses }) {
  if (HAS_TREASURY) {
    button.textContent = count ? `💶 Bilan : ${formatAmount(rest)}` : "💶 Bilan";
  } else if (expenses) button.textContent = `💶 Frais : ${formatAmount(expenses)}`;
}

/** Un bouton par setlist prévue pour ce concert, et par liste à cocher. */
function showSetlists(refs, band, event, refresh) {
  const checklists = listEventChecklists(band, event.id);
  const setlists = band.sls.filter(({ ev: eventId }) => eventId === event.id);
  if (!setlists.length && !checklists.length) refs.setlists.remove();
  for (const { id, name } of setlists) {
    const { content, refs: row } = render("event-setlist");
    row.open.textContent = `📋 ${name}`;
    row.open.addEventListener("click", () => openBandSetlist(getBands().indexOf(band), id));
    refs.setlists.append(content);
  }
  for (const list of checklists) {
    const { content, refs: row } = render("event-setlist");
    row.open.textContent = `☑️ ${list.n} ${describeProgress(list)}`;
    row.open.addEventListener("click", () =>
      openChecklist({ band, source: createBandSource(band), id: list.id, refresh }),
    );
    refs.setlists.append(content);
  }
}

function describeAnswers(event) {
  const answers = listAnswers(event);
  const coming = answers.coming.map(getFirstName);
  const absent = answers.absent.map(getFirstName);
  return [coming.length && `✅ ${coming.join(", ")}`, absent.length && `❌ ${absent.join(", ")}`]
    .filter(Boolean)
    .join(" · ");
}

function showNotes(refs, band, notes) {
  if (!notes) {
    refs.notes.remove();
    return;
  }
  const lines = [
    [refs.worked, describeNotes(band, notes, WORKED)],
    [refs.toReview, describeNotes(band, notes, TO_REVIEW)],
    [refs.notesAuthor, getFirstName(notes.by)],
  ];
  for (const [element, text] of lines) {
    if (text) element.textContent = text;
    else element.parentElement.remove();
  }
}

/** « Je viens » et « Absent » : seulement si on a un pseudo. */
function mountAnswers(refs, content, event, refresh) {
  const pseudo = getMyPseudo();
  if (!pseudo) {
    refs.myAnswer.remove();
    return;
  }
  for (const button of content.querySelectorAll("[data-answer]")) {
    const answer = Number(button.dataset.answer);
    const isChosen = event.rsvp?.[pseudo] === answer;
    button.classList.toggle("sf", isChosen);
    button.setAttribute("aria-pressed", isChosen);
    button.addEventListener("click", () => {
      answerEvent(event, pseudo, answer);
      saveData();
      refresh();
    });
  }
}
