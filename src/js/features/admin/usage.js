/**
 * Statistiques d'utilisation : un signal par jour et par appareil, avec le nombre d'ouvertures
 * de chaque écran. La personne peut les désactiver dans les réglages.
 */
import { getLanguage, getSpace, getVersionCode } from "../../shared/legacy.js";
import { isTestVersion } from "../../shared/app-version.js";
import { getDeviceKind } from "../../shared/legacy-account.js";
import { getDeviceId } from "../../shared/legacy-settings.js";
import { readSetting, writeSetting } from "../../shared/storage.js";
import { toDay } from "./days.js";
import { isMissingFromServer, sendAnyway } from "./server.js";
import { isInstalledApp } from "../../shared/device.js";

const OPT_OUT_KEY = "tc_nostat";
const COUNTERS_KEY = "tc_use";
const MAX_SCREENS = 80;
const FIRST_SEND_DELAY_MS = 15 * 1000;
const SEND_INTERVAL_MS = 10 * 60 * 1000;

/** `lastSent` évite de renvoyer deux fois la même chose. */
const state = { isDisabled: false, lastSent: "" };

export const isUsageShared = () => localStorage.getItem(OPT_OUT_KEY) !== "1";
export function shareUsage(isShared) {
  if (isShared) localStorage.removeItem(OPT_OUT_KEY);
  else localStorage.setItem(OPT_OUT_KEY, "1");
}

/** Compte une ouverture d'écran : `t:cat` pour un onglet, `a:grid` pour une fenêtre. */
export function countScreen(screen) {
  if (!isUsageShared()) return;
  const usage = readTodayUsage();
  const isKnown = Boolean(usage.c[screen]);
  if (isKnown || Object.keys(usage.c).length < MAX_SCREENS) {
    usage.c[screen] = (usage.c[screen] || 0) + 1;
  }
  writeSetting(COUNTERS_KEY, usage);
}

/** `{ d: jour, c: { écran: ouvertures } }` ; les compteurs repartent à zéro chaque jour. */
function readTodayUsage() {
  const today = toDay(new Date());
  const usage = readSetting(COUNTERS_KEY, null);
  return usage?.d === today ? usage : { d: today, c: {} };
}

export async function sendUsage() {
  if (state.isDisabled || !isUsageShared() || !navigator.onLine) return;
  const { d: day, c: counters } = readTodayUsage();
  const signal = {
    p_day: day,
    p_dev: getDeviceId(),
    p_ver: getVersionCode(),
    p_device: getDeviceKind(),
    p_space: getSpace(),
    p_lang: getLanguage(),
    p_inst: isInstalledApp(),
    p_beta: isTestVersion(),
    p_uses: counters,
  };
  const content = JSON.stringify(signal);
  if (content === state.lastSent) return;
  try {
    await sendAnyway("/rest/v1/rpc/tc_ping", signal);
    state.lastSent = content;
  } catch (error) {
    state.isDisabled = isMissingFromServer(error, "tc_ping");
  }
}

export function startSendingUsage() {
  setTimeout(sendUsage, FIRST_SEND_DELAY_MS);
  setInterval(() => {
    if (!document.hidden) sendUsage();
  }, SEND_INTERVAL_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) sendUsage();
  });
}
