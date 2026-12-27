/** Agenda : sessions, concerts ou carte. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { describeError, isSignedIn, showScreen } from "../../../bridges/common.js";
import { createGuestConcerts } from "../../../bridges/guest-concerts.js";
import { openSessionEditor } from "../page/editor.js";
import { COUNTRIES, getDivision } from "../places.js";
import { isActiveAnnouncement } from "../schedule.js";
import { agenda, CONCERTS, MAP, SESSIONS, WHOLE_YEAR } from "../state.js";
import { fetchAnnouncements, fetchSessions } from "../store.js";
import { createNote, render } from "../templates.js";
import { createAgendaList } from "./list.js";
import { showMap } from "./map-view.js";

const VIEWS = [
  [SESSIONS, "📍 Sessions"],
  [CONCERTS, "🎤 Concerts"],
  [MAP, "🗺 Carte"],
];
const PERIODS = [
  { value: "7", label: "Les 7 prochains jours" },
  { value: "31", label: "Le mois qui vient" },
  { value: WHOLE_YEAR, label: "Toutes les sessions" },
];

/** `showSessions` redessine l'onglet : l'agenda, ou la page de la session qu'on vient d'ouvrir. */
export async function showAgenda(showSessions) {
  if (!isSignedIn()) {
    showScreen(render("sessions-signed-out").content);
    return;
  }
  const { content, refs } = render("agenda");
  const redraw = () => showAgenda(showSessions);
  const openSession = (session) => {
    agenda.session = session;
    showSessions();
  };
  const drawList = () => refs.list.replaceChildren(createAgendaList(openSession));
  fillViews(refs.views, redraw);
  refs.heading.replaceWith(render(`agenda-heading-${agenda.view}`).content);
  fillPlace(refs, { redraw, onChange: agenda.view === MAP ? () => {} : drawList });
  if (agenda.view === MAP) refs.options.remove();
  else fillOptions(refs, drawList);
  content.prepend(createGuestConcerts());
  showScreen(content);
  if (agenda.view === MAP) {
    showMap(refs.list, openSession);
    return;
  }
  try {
    await loadAgenda();
  } catch (error) {
    refs.list.replaceChildren(createNote(describeError(error)));
    return;
  }
  if (refs.list.isConnected) drawList();
}

async function loadAgenda() {
  agenda.sessions = await fetchSessions();
  if (agenda.announcements) return;
  const announcements = (await fetchAnnouncements()).filter((post) => isActiveAnnouncement(post));
  // De la plus récente à la plus ancienne : on garde la première de chaque session.
  agenda.announcements = {};
  for (const post of announcements) agenda.announcements[post.session_id] ??= post;
}

function fillViews(container, redraw) {
  for (const [view, label] of VIEWS) {
    const button = document.createElement("button");
    button.textContent = label;
    button.classList.toggle("on", agenda.view === view);
    button.addEventListener("click", () => {
      agenda.view = view;
      redraw();
    });
    container.append(button);
  }
}

function fillPlace(refs, { redraw, onChange }) {
  addOptions(refs.country, [{ value: "", label: "🌍 Tous les pays" }, ...COUNTRIES]);
  selectValue(refs.country, agenda.country);
  refs.country.addEventListener("change", () => {
    agenda.country = refs.country.value;
    agenda.region = "";
    redraw();
  });
  const division = getDivision(agenda.country);
  if (!division) {
    refs.region.remove();
    return;
  }
  addOptions(refs.region, [{ value: "", label: division.all }, ...division.regions]);
  selectValue(refs.region, agenda.region);
  refs.region.addEventListener("change", () => {
    agenda.region = refs.region.value;
    onChange();
  });
}

function fillOptions(refs, drawList) {
  const isConcerts = agenda.view === CONCERTS;
  addOptions(refs.period, PERIODS);
  selectValue(refs.period, agenda.period);
  refs.period.addEventListener("change", () => {
    agenda.period = refs.period.value;
    drawList();
  });
  refs.onlyMine.textContent = isConcerts ? "🔔 Mes concerts" : "🔔 Mes sessions";
  refs.onlyMine.classList.toggle("p", agenda.onlyMine);
  refs.onlyMine.addEventListener("click", () => {
    agenda.onlyMine = !agenda.onlyMine;
    refs.onlyMine.classList.toggle("p", agenda.onlyMine);
    drawList();
  });
  refs.add.textContent = isConcerts ? "＋ Annoncer un concert" : "＋ Ajouter une session";
  refs.add.addEventListener("click", () => openSessionEditor({ isConcert: isConcerts }));
}
