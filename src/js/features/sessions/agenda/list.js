/** Liste de l'agenda, jour par jour. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { getLanguage } from "../../../bridges/common.js";
import { abbreviateRegion, describePlace } from "../places.js";
import { describeSchedule, formatDay, toDayCode } from "../schedule.js";
import { agenda, CONCERTS, WHOLE_YEAR } from "../state.js";
import { createHeading, render } from "../templates.js";
import { buildAgenda, isConcert } from "./agenda-items.js";

const HAS_REPERTOIRE_COLOR = "#2e9e5b";
const DEFAULT_COLOR = "var(--ac)";

export function createAgendaList(openSession) {
  const { days, undated, ended } = buildAgenda(agenda.sessions, agenda);
  const content = document.createDocumentFragment();
  const addSection = (heading, sessions) => {
    const cards = sessions.map((session) => createSessionCard(session, openSession));
    content.append(heading, ...cards);
  };
  for (const { date, sessions } of days) addSection(createDayHeading(date), sessions);
  if (undated.length) addSection(createHeading("Dates variables"), undated);
  if (ended.length) addSection(createHeading("✔️ Sessions terminées"), ended);
  if (!content.childNodes.length) {
    const { content: card, refs } = render("agenda-empty");
    refs.message.textContent = explainEmptyAgenda();
    return card;
  }
  return content;
}

function createDayHeading(date) {
  const { content, refs } = render("agenda-day");
  if (toDayCode(date) !== toDayCode(new Date())) refs.today.remove();
  refs.day.textContent = formatDay(date, getLanguage());
  return content;
}

function explainEmptyAgenda() {
  if (agenda.view === CONCERTS) {
    return "Aucun concert annoncé pour l’instant. Annonce le prochain de ton groupe !";
  }
  const place = agenda.region ? " ici" : "";
  const period = agenda.period === WHOLE_YEAR ? "" : " sur cette période";
  return `Aucune session${place}${period} pour l’instant. Ajoute celles que tu connais !`;
}

export const getSessionSymbol = (session) => (isConcert(session) ? "🎤" : "📍");

function createSessionCard(session, openSession) {
  const { card, ...refs } = render("agenda-session").refs;
  const { rep: hasRepertoire, memberCount } = session;
  setCssVariables(card, { "--rc": hasRepertoire ? HAS_REPERTOIRE_COLOR : DEFAULT_COLOR });
  refs.symbol.textContent = getSessionSymbol(session);
  refs.name.textContent = session.name;
  const announcement = agenda.announcements?.[session.id];
  setTextOrRemove(refs.announcement, announcement && `📢 ${announcement.body}`);
  setTextOrRemove(refs.time, session.heure);
  const region = abbreviateRegion(session.departement);
  refs.place.textContent = `${describePlace(session)}${region ? ` (${region})` : ""}`;
  refs.schedule.textContent = describeSchedule(session, getLanguage());
  const plural = memberCount > 1 ? "s" : "";
  setTextOrRemove(
    refs.repertoire,
    hasRepertoire && ` · 🗂 répertoire : ${memberCount} musicien${plural}`,
  );
  card.addEventListener("click", () => openSession(session));
  return card;
}
