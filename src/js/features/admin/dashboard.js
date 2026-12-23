/** Tableau de bord : activité, versions et écrans utilisés, pour l'administrateur. */
import { setCssVariables } from "../../shared/dom.js";
import { findTabName, getLanguage, isAdministrator } from "../../bridges/common.js";
import { listLastDays } from "./days.js";
import { openErrorsLog } from "./errors-log.js";
import { createMessage, loadInto, openPanel, render } from "./templates.js";
import { sendUsage } from "./usage.js";

const DAY_COUNT = 30;
const SCREENS = {
  "a:grid": "🎸 Éditeur de grille",
  "a:gridview": "🎸 Grille en plein écran",
  "a:diag": "🎼 Éditeur de diagrammes",
};
const SPACES = { s: "🎻 Session", b: "👥 Groupe", e: "🎓 Enseignement" };
const LANGUAGES = { fr: "🇫🇷 Français", en: "🇬🇧 English" };

export async function openDashboard() {
  if (!isAdministrator()) return;
  const { statistics, refresh } = openPanel("dashboard");
  refresh.addEventListener("click", () => drawStatistics(statistics));
  await sendUsage();
  drawStatistics(statistics);
}

async function drawStatistics(container) {
  const answer = await loadInto(container, {
    path: "/rest/v1/rpc/tc_stats",
    options: { method: "POST", body: "{}" },
    name: "tc_stats",
    retry: () => drawStatistics(container),
  });
  if (!answer) return;

  const { content, refs } = render("statistics");
  showCounts(refs, answer);
  showDays(refs, answer.days || []);
  drawBars(refs.screens, answer.uses, nameScreen);
  drawBars(refs.versions, answer.ver);
  drawBars(refs.devices, answer.dev);
  drawBars(refs.spaces, answer.space, (space) => SPACES[space] || space);
  drawBars(refs.languages, answer.lang, (language) => LANGUAGES[language] || language);
  drawBars(refs.installations, [
    { k: "✅ Installée", n: answer.inst?.y },
    { k: "🌐 Navigateur", n: answer.inst?.n },
  ]);
  const recent = (answer.recent || []).map(createRecentAccount);
  refs.recent.append(...(recent.length ? recent : [createMessage("—")]));
  refs.openErrors.addEventListener("click", openErrorsLog);
  container.replaceChildren(content);
}

/** Écrit chaque nombre dans sa case ; un nombre absent vaut 0. */
function showCounts(refs, { act: activity = {}, acc: accounts = {}, tot: totals = {}, newdev }) {
  const counts = {
    devicesToday: activity.d1,
    devicesWeek: activity.d7,
    devicesMonth: activity.d30,
    newDevices: newdev,
    accounts: accounts.n,
    accountsWeek: accounts.n7,
    accountsMonth: accounts.n30,
    signedInWeek: activity.u7,
    publicCatalogues: totals.pub,
    messages: totals.msg30,
    shares: totals.sh30,
    sessions: totals.ses,
    newFeedback: totals.fb,
    recentErrors: totals.err7,
  };
  for (const [name, count] of Object.entries(counts)) {
    refs[name].textContent = Number(count) || 0;
  }
}

/** Un bâton par jour, même les jours sans activité. */
function showDays(refs, days) {
  const counts = new Map(days.map(({ d: day, n: count }) => [day, Number(count) || 0]));
  const lastDays = listLastDays(DAY_COUNT, new Date());
  const max = Math.max(1, ...lastDays.map((day) => counts.get(day) || 0));
  for (const day of lastDays) {
    const count = counts.get(day) || 0;
    const { content, refs: dayRefs } = render("day");
    dayRefs.day.title = `${day} : ${count}`;
    setCssVariables(dayRefs.day, { "--share": `${Math.round((count / max) * 100)}%` });
    refs.days.append(content);
  }
  const withoutYear = (day) => day.slice(5);
  refs.firstDay.textContent = withoutYear(lastDays[0]);
  refs.lastDay.textContent = withoutYear(lastDays[DAY_COUNT - 1]);
}

/** `rows` : `[{ k: nom, n: nombre }]`. */
function drawBars(container, rows, getLabel = (name) => name || "?") {
  if (!rows?.length) {
    container.append(createMessage("—"));
    return;
  }
  const counts = rows.map(({ n: count }) => Number(count) || 0);
  const max = Math.max(1, ...counts);
  rows.forEach(({ k: name }, index) => {
    const { content, refs } = render("bar");
    refs.label.textContent = getLabel(name);
    refs.count.textContent = counts[index];
    setCssVariables(refs.bar, { "--share": `${Math.round((counts[index] / max) * 100)}%` });
    container.append(content);
  });
}

const nameScreen = (screen) => SCREENS[screen] || findTabName(screen.replace(/^t:/, "")) || screen;

function createRecentAccount({ p: pseudo, t: date, v: version, dv: device }) {
  const { content, refs } = render("recent-account");
  const day = new Date(date).toLocaleString(getLanguage() === "en" ? "en-GB" : "fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  refs.pseudo.textContent = pseudo || "?";
  refs.details.textContent = `${day} · ${version || ""} · ${device || ""}`;
  return content;
}
