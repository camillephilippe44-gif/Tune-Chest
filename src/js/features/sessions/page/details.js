/** Carte principale d'une session : où, quand, lien, plan, inscription. */
import { mountDirections } from "../../../bridges/directions.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { isConcert } from "../agenda/agenda-items.js";
import { joinSession, leaveSession } from "../join.js";
import { describeRegion } from "../places.js";
import { describeSchedule, formatDay } from "../schedule.js";
import { render } from "../templates.js";
import { buildMapFrame } from "./map-frame.js";

export function createDetails({ session, members, nextDate, language, refresh }) {
  const { card, ...refs } = render("session-details").refs;
  refs.venue.textContent = session.lieu || "";
  refs.address.textContent = session.adresse || session.ville || "";
  const region = describeRegion(session.departement);
  if (region) refs.region.textContent = region;
  else refs.regionPart.remove();
  refs.schedule.textContent = describeSchedule(session, language);
  fillNextDate(refs, { session, nextDate, language });
  setTextOrRemove(refs.info, session.info);
  fillLink(refs, session);
  fillMap(refs, session);
  fillJoinButtons(refs, session, refresh);
  fillMembers(refs, members);
  return card;
}

function fillNextDate(refs, { session, nextDate, language }) {
  if (nextDate) refs.nextDay.textContent = formatDay(nextDate, language);
  else refs.next.remove();
  const isOver = session.freq === "once" && !nextDate;
  if (!isOver) refs.over.remove();
  if (!session.isAdmin) refs.reschedule.remove();
}

function fillLink(refs, session) {
  if (!/^https?:\/\//.test(session.link || "")) {
    refs.linkRow.remove();
    return;
  }
  refs.link.href = session.link;
  refs.link.textContent = isConcert(session) ? "🎟 Billetterie / infos ↗" : "🎟 Lien ↗";
}

function fillMap(refs, session) {
  if (session.lat == null || session.lon == null) {
    refs.map.remove();
    return;
  }
  refs.mapFrame.src = buildMapFrame(session);
  mountDirections(refs.route, { lat: session.lat, lon: session.lon });
}

function fillJoinButtons(refs, session, refresh) {
  if (session.isMember) refs.join.remove();
  else refs.leave.remove();
  refs.join.addEventListener("click", async () => {
    refs.join.disabled = true;
    if (await joinSession(session.id)) refresh();
    else refs.join.disabled = false;
  });
  refs.leave.addEventListener("click", async () => {
    if (await leaveSession(session)) refresh();
  });
}

function fillMembers(refs, members) {
  const plural = members.length > 1 ? "s" : "";
  refs.memberCount.textContent = `👥 ${members.length} inscrit${plural}`;
  const names = members.map(({ pseudo }) => pseudo || "?").join(", ");
  setTextOrRemove(refs.memberNames, names && ` : ${names}`);
}
