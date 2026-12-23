/** Morceaux en commun : tout ce que connaissent les inscrits d'une session. */
import {
  describeError,
  getLanguage,
  getMyId,
  isAdministrator,
  normalizeTitle,
  openTab,
  scrollToTop,
  showScreen,
  stopPlayback,
} from "../../../shared/legacy.js";
import { openConversation } from "../../../shared/legacy-musicians.js";
import { setTextOrRemove } from "../../../shared/dom.js";
import { joinSession, leaveSession } from "../join.js";
import { createOwnTuneFinder } from "../owned-tunes.js";
import { openSessionEditor } from "../page/editor.js";
import { describePlace } from "../places.js";
import { describeSchedule, findNextDate, toDayCode } from "../schedule.js";
import { agenda, common } from "../state.js";
import { fetchAnswers, fetchCatalogues, fetchMembers } from "../store.js";
import { createNote, createTitleBar, render } from "../templates.js";
import { mergeCatalogues } from "./merge.js";
import { showSharedSets } from "./sets-view.js";
import { showSharedTunes } from "./tunes-view.js";

const UNKNOWN_PSEUDO = "?";

export async function showCommonTunes() {
  const { session } = common;
  const { content, body } = createTitleBar({
    backLabel: "← Session",
    symbol: "🤝",
    title: session.name,
    loadingText: "Chargement du répertoire…",
    onBack: () => openSession(session),
  });
  showScreen(content);
  await drawRepertoire(body, session);
}

function openSession(session) {
  common.session = null;
  stopPlayback();
  agenda.session = session;
  openTab("agd");
  scrollToTop();
}

async function drawRepertoire(body, session) {
  try {
    if (!common.repertoire) await loadRepertoire(session);
  } catch (error) {
    body.replaceChildren(createNote(describeError(error)));
    return;
  }
  if (!body.isConnected) return;
  const findOwnTune = createOwnTuneFinder();
  const context = {
    session,
    findOwnTune,
    /** Mes morceaux « à apprendre » ne comptent pas. */
    isKnown: ({ title }) => {
      const ownTune = findOwnTune(title);
      return Boolean(ownTune && !ownTune.learn);
    },
    redraw: () => drawRepertoire(body, session),
    reload: () => {
      common.repertoire = null;
      common.openKey = null;
      return drawRepertoire(body, session);
    },
  };
  const { content, refs } = render("common");
  refs.summary.replaceWith(createSummary(session, context));
  fillCounts(refs, context);
  fillTabs(refs, context);
  body.replaceChildren(content);
  if (common.view === "sets") showSharedSets(refs.list, context);
  else showSharedTunes(refs.list, context);
}

async function loadRepertoire(session) {
  const nextDate = findNextDate(session);
  const [members, answers] = await Promise.all([
    fetchMembers(session.id),
    nextDate ? fetchAnswers(session.id, toDayCode(nextDate)) : null,
  ]);
  const present = answers?.filter(({ going }) => going).map(({ user_id: userId }) => userId);
  const presentIds = present ? new Set(present) : null;
  const isCounted = ({ user_id: userId }) =>
    common.filters.among !== "present" || !presentIds || presentIds.has(userId);
  const counted = members.filter(isCounted);
  const catalogues = await fetchCatalogues(counted.map(({ user_id: userId }) => userId));
  session.isMember = members.some(({ user_id: userId }) => userId === getMyId());
  session.memberCount = members.length;
  common.members = counted;
  common.presentIds = presentIds;
  common.repertoire = mergeCatalogues(catalogues, normalizeTitle);
}

function createSummary(session, { reload }) {
  const { card, ...refs } = render("common-summary").refs;
  const place = describePlace(session);
  setTextOrRemove(refs.place, place && `${place} · `);
  refs.schedule.textContent = describeSchedule(session, getLanguage());
  setTextOrRemove(refs.info, session.info);
  fillMembers(refs);
  if (session.isMember) refs.join.remove();
  else refs.leave.remove();
  refs.join.addEventListener("click", async () => {
    refs.join.disabled = true;
    if (await joinSession(session.id)) reload();
    else refs.join.disabled = false;
  });
  refs.leave.addEventListener("click", async () => {
    if (await leaveSession(session)) reload();
  });
  refs.open.addEventListener("click", () => openSession(session));
  const canEdit = session.created_by === getMyId() || isAdministrator();
  if (!canEdit) refs.edit.remove();
  refs.edit.addEventListener("click", () => openSessionEditor({ session }));
  return card;
}

function fillMembers(refs) {
  const { members, repertoire } = common;
  members.forEach((member, index) => {
    if (index) refs.members.append(", ");
    refs.members.append(createMember(member));
  });
  if (members.length) refs.nobody.remove();
  const hiddenCount = members.length - repertoire.catalogueCount;
  setTextOrRemove(refs.hidden, hiddenCount > 0 && ` (${hiddenCount} sans catalogue visible)`);
}

/** Toucher un nom ouvre la conversation avec ce musicien. */
function createMember({ user_id: userId, pseudo }) {
  const name = pseudo || UNKNOWN_PSEUDO;
  if (userId === getMyId()) return name;
  const { member } = render("common-member").refs;
  member.textContent = name;
  member.addEventListener("click", () => openConversation(userId, pseudo || ""));
  return member;
}

function fillCounts(refs, { isKnown, redraw }) {
  const { tunes } = common.repertoire;
  const knownCount = tunes.filter(isKnown).length;
  refs.count.textContent = `${tunes.length} morceaux dans le répertoire commun`;
  refs.known.textContent = `🤝 ${knownCount} que tu connais`;
  refs.unknown.textContent = `✨ ${tunes.length - knownCount} que tu n’as pas`;
  const show = (shared) => {
    common.view = "tunes";
    common.filters.shared = shared;
    redraw();
  };
  refs.known.addEventListener("click", () => show("known"));
  refs.unknown.addEventListener("click", () => show("unknown"));
}

function fillTabs(refs, { redraw }) {
  refs.sets.textContent = `📑 Suites (${common.repertoire.sets.length})`;
  for (const view of ["tunes", "sets"]) {
    refs[view].classList.toggle("p", common.view === view);
    refs[view].addEventListener("click", () => {
      common.view = view;
      common.openKey = null;
      stopPlayback();
      redraw();
    });
  }
}
