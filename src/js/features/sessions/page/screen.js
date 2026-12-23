/** Page d'une session ou d'un concert : lieu, dates, inscrits, présences, discussion. */
import {
  getLanguage,
  getMyId,
  isAdministrator,
  openTab,
  scrollToTop,
  showScreen,
} from "../../../bridges/common.js";
import { getSessionSymbol } from "../agenda/list.js";
import { findNextDate, toDayCode } from "../schedule.js";
import { agenda, openCommonTunes, openOfficial } from "../state.js";
import { fetchAdmins, fetchAnswers, fetchMembers } from "../store.js";
import { createTitleBar, render } from "../templates.js";
import { createAdminsPart } from "./admins.js";
import { createDetails } from "./details.js";
import { showDiscussion } from "./discussion.js";
import { createPresence } from "./presence.js";

export async function showSessionPage() {
  const { session } = agenda;
  const { content, body } = createTitleBar({
    backLabel: "← Sessions",
    symbol: getSessionSymbol(session),
    title: session.name,
    loadingText: "Chargement…",
    onBack: () => {
      agenda.session = null;
      agenda.announcements = null;
      openTab("agd");
    },
  });
  showScreen(content);
  await drawPage(body, session);
}

async function drawPage(body, session) {
  const nextDate = findNextDate(session);
  const people = await loadPeople(session, nextDate);
  if (!body.isConnected) return;
  rememberMyRole(session, people);
  const context = {
    session,
    ...people,
    nextDate,
    language: getLanguage(),
    refresh: () => drawPage(body, session),
  };
  const { content, refs } = render("session-page");
  refs.details.replaceWith(createDetails(context));
  if (nextDate) refs.presence.replaceWith(createPresence(context));
  else refs.presence.remove();
  refs.common.addEventListener("click", () => {
    openCommonTunes(session);
    openTab("ses");
    scrollToTop();
  });
  refs.official.addEventListener("click", () => {
    openOfficial(session);
    openTab("off");
    scrollToTop();
  });
  refs.admins.replaceWith(createAdminsPart(context));
  body.replaceChildren(content);
  showDiscussion(session, refs);
}

async function loadPeople({ id }, nextDate) {
  try {
    const [admins, members, answers] = await Promise.all([
      fetchAdmins(id),
      fetchMembers(id),
      nextDate ? fetchAnswers(id, toDayCode(nextDate)) : [],
    ]);
    return { admins, members, answers };
  } catch (error) {
    console.warn("Inscrits non chargés", error);
    return { admins: [], members: [], answers: [] };
  }
}

/** Gardé sur la session : les écrans des répertoires s'en servent aussi. */
function rememberMyRole(session, { admins, members }) {
  const me = getMyId();
  const isMe = ({ user_id: userId }) => userId === me;
  session.isAdmin = session.created_by === me || admins.some(isMe) || isAdministrator();
  session.isMember = members.some(isMe);
  session.memberCount = members.length;
}
