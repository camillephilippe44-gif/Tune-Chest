/** Cartes des concerts où l'on remplace : répondre, puis ouvrir la page du concert. */
import { getMusicianFirstName, loadNamesOf } from "../../bridges/band-names.js";
import {
  checkInbox,
  confirmAction,
  describeError,
  formatLongDay,
  notify,
  toast,
} from "../../bridges/common.js";
import { setTextOrRemove } from "../../shared/dom.js";
import { openConcert } from "./concert-page.js";
import {
  AVAILABLE,
  describeKind,
  INVITED,
  isGone,
  isWaiting,
  sortConcerts,
  writeAnswer,
} from "./concerts.js";
import { answer, getConcerts, hasChanged, loadConcerts, removeConcert } from "./store.js";
import { render } from "./templates.js";

export const describeDay = ({ d: day, h: hour }) =>
  `${formatLongDay(day)}${hour ? ` · ${hour}` : ""}`;

/** Se met à jour toute seule ; ne prend aucune place s'il n'y a rien à montrer. */
export function createList({ onlyInvited = false } = {}) {
  const container = document.createElement("div");
  /** Deux touches de suite ne doivent pas envoyer deux réponses. */
  let isReplying = false;
  draw();
  loadConcerts()
    .then(draw)
    .then(() => loadNamesOf(getConcerts().map(({ created_by: author }) => author)))
    .then((hasNewNames) => hasNewNames && draw());
  return container;

  function draw() {
    const { upcoming, past } = sortConcerts(getConcerts());
    const shown = onlyInvited ? upcoming.filter((concert) => isWaiting(concert)) : upcoming;
    container.replaceChildren(...shown.map(createCard));
    if (!onlyInvited && past.length) container.append(createPast(past));
  }

  function createPast(concerts) {
    const { content, refs } = render("past-concerts");
    refs.concerts.append(...concerts.map(createCard));
    return content;
  }

  function createCard(concert) {
    const { content, refs } = render("guest-concert");
    const { band, ev: event } = concert.data;
    refs.band.textContent = band;
    refs.kind.textContent = describeKind(concert);
    refs.date.textContent = `📅 ${describeDay(event)}`;
    setTextOrRemove(refs.place, event.lieu && `📍 ${event.lieu}`);
    setTextOrRemove(refs.caller, getMusicianFirstName(concert.created_pseudo));
    if (concert.status !== INVITED || !concert.created_pseudo) refs.callerLine.remove();
    showState(refs, concert);
    refs.open.addEventListener("click", () => openConcert(concert.id, draw));
    refs.accept.addEventListener("click", () => reply(concert, true));
    refs.refuse.addEventListener("click", () => reply(concert, false));
    refs.remove.addEventListener("click", () => remove(concert));
    return content;
  }

  async function reply(concert, isAvailable) {
    if (isReplying) return;
    isReplying = true;
    const day = describeDay(concert.data.ev);
    if (await tryTo(() => answer(concert, isAvailable, writeAnswer(concert, isAvailable, day)))) {
      if (isAvailable) {
        toast("✅ C’est noté", "Le concert reste dans 📍 Sessions / concerts.");
        openConcert(concert.id, draw);
      }
      checkInbox();
    }
    isReplying = false;
    draw();
  }

  async function remove(concert) {
    if (!(await confirmAction("Retirer ce concert de ta liste ?"))) return;
    await tryTo(() => removeConcert(concert));
    draw();
  }
}

function showState(refs, concert) {
  const { status, data } = concert;
  const isAccepted = status === AVAILABLE;
  if (isGone(concert)) {
    refs.state.textContent = "⚠️ Cette date n’est plus prévue.";
    for (const button of [refs.open, refs.accept, refs.refuse]) button.remove();
    refs.changed.remove();
    return;
  }
  if (isAccepted) refs.accept.remove();
  else if (status !== INVITED) refs.refuse.remove();
  if (data.ev.opt) refs.state.textContent = "⏳ Pas encore confirmé par l’organisateur";
  else if (isAccepted) refs.state.textContent = "✅ Tu as dit que tu es disponible";
  else if (status === INVITED) refs.state.remove();
  else refs.state.textContent = "❌ Tu as dit que tu n’es pas disponible";
  refs.open.classList.toggle("p", isAccepted);
  refs.refuse.textContent = isAccepted ? "❌ Je ne peux plus" : "❌ Pas disponible";
  if (status === INVITED || isAccepted) refs.remove.remove();
  if (!hasChanged(concert)) refs.changed.remove();
}

async function tryTo(action) {
  try {
    await action();
    return true;
  } catch (error) {
    notify(describeError(error));
    return false;
  }
}
