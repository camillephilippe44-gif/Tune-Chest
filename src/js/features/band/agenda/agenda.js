/** Agenda du groupe : répétitions, concerts, sondages de dates. */
import { openContactsDialog } from "../contacts/contacts-dialog.js";
import { CONCERT, getCurrentDay, listEvents, REHEARSAL } from "./events.js";
import { createEventCard } from "./event-card.js";
import { openEventEditor } from "./event-editor.js";
import { describeNotes, findLatestNotes, TO_REVIEW } from "./notes.js";
import { openOptionEditor } from "./option-editor.js";
import { createPollCard } from "./poll-card.js";
import { openPollEditor } from "./poll-editor.js";
import { formatShortDay } from "../../../bridges/common.js";
import { createGuestConcerts } from "../../../bridges/guest-concerts.js";
import { openActionSheet } from "../../../bridges/songs.js";
import { updateView, view } from "../store.js";
import { createMessage, render } from "../templates.js";

const NOTHING_PLANNED =
  "Rien de prévu. Touche ＋ Ajouter une date pour une répétition, un concert ou un sondage.";
const INVITE_OTHERS =
  "Pour inviter les autres musiciens : touche ⋯ à côté du nom du groupe, puis ＋ Ajouter un musicien.";

/** Tout ce qui s'ajoute à l'agenda, derrière un seul bouton. */
function chooseNewDate(band, refresh) {
  openActionSheet("Ajouter une date", [
    { label: "🎵 Répétition", action: () => openEventEditor(band, null, REHEARSAL, refresh) },
    { label: "🎤 Concert", action: () => openEventEditor(band, null, CONCERT, refresh) },
    {
      label: "⏳ Concert en option",
      detail: "L’organisateur n’a pas encore confirmé.",
      action: () => openOptionEditor(band, null, refresh),
    },
    {
      label: "📊 Sondage de dates",
      detail: "Pour trouver une date où tout le monde peut venir.",
      action: () => openPollEditor(band, refresh),
    },
  ]);
}

export function createAgenda(band, refresh) {
  const { content, refs } = render("agenda");
  refs.add.addEventListener("click", () => chooseNewDate(band, refresh));
  refs.contacts.addEventListener("click", () => openContactsDialog(band, refresh));
  refs.guestConcerts.replaceWith(createGuestConcerts());
  const openPollsFirst = (a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0);
  const polls = [...band.polls].sort(openPollsFirst);
  refs.polls.append(...polls.map((poll) => createPollCard(band, poll, refresh)));

  const today = getCurrentDay();
  showWhatToReview(refs, band, today);
  const { upcoming, past } = listEvents(band.ev, today);
  const toCard = (event) => createEventCard(band, event, refresh);
  refs.upcoming.append(
    ...(upcoming.length ? upcoming.map(toCard) : [createMessage(NOTHING_PLANNED)]),
  );
  if (!band.sh && !upcoming.length) refs.upcoming.append(createMessage(INVITE_OTHERS));
  if (past.length) {
    refs.togglePast.textContent = view.past
      ? "Masquer les dates passées"
      : `Voir les dates passées (${past.length})`;
    refs.togglePast.addEventListener("click", () => {
      updateView({ past: view.past ? 0 : 1 });
      refresh();
    });
  } else refs.pastTitle.remove();
  if (view.past) refs.past.append(...past.map(toCard));
  return content;
}

/** Rappel : ce qui était à revoir après la dernière répétition. */
function showWhatToReview(refs, band, today) {
  const event = findLatestNotes(band.ev, today);
  const text = event && describeNotes(band, event.nt, TO_REVIEW);
  if (!text) {
    refs.review.remove();
    return;
  }
  refs.reviewDate.textContent = formatShortDay(event.d);
  refs.reviewText.textContent = text;
}
