/**
 * Séance du jour, réglages et journal, enregistrés avec le catalogue (donc synchronisés) :
 * `rvs` séance `{ d: jour, ids, done }`, `rvc` réglages, `rvlog` journal, `rvt0` premier jour.
 */
import { findTune, getData, getTunes, saveData } from "../../bridges/common.js";
import {
  answerReview,
  countDue,
  countStreak,
  dayNumber,
  DEFAULT_SETTINGS,
  dueDate,
  isTracked,
  logPlayedTune,
  pickSession,
} from "./schedule.js";

const TUNES_LIMITS = { min: 2, max: 20 };
const AGE_LIMITS = { min: 5, max: 120 };

export const getSettings = () => ({ ...DEFAULT_SETTINGS, ...getData().rvc });

export function saveSettings({ tuneCount, age }) {
  getData().rvc = {
    n: clamp(tuneCount || DEFAULT_SETTINGS.n, TUNES_LIMITS),
    age: clamp(age || DEFAULT_SETTINGS.age, AGE_LIMITS),
  };
  saveData();
}

const clamp = (value, { min, max }) => Math.max(min, Math.min(max, value));

const getContext = () => ({
  settings: getSettings(),
  startedAt: getData().rvt0,
  now: Date.now(),
});

/** Morceaux de la séance du jour ; créée au premier affichage de la journée. */
export function getTodaySession() {
  const data = getData();
  if (data.rvs?.d === dayNumber(Date.now())) {
    const tunes = data.rvs.ids.map(findTune).filter(Boolean);
    if (tunes.length) return tunes;
  }
  return createSession(false);
}

export const startAnotherSession = () => createSession(true);

function createSession(anyDate) {
  const data = getData();
  data.rvt0 ||= Date.now();
  const tunes = pickSession(getTunes(), getContext(), anyDate);
  data.rvs = {
    d: dayNumber(Date.now()),
    ids: tunes.map((tune) => String(tune.id)),
    done: [],
  };
  saveData();
  return tunes;
}

export function recordAnswer(tune, isSuccess) {
  const data = getData();
  const now = Date.now();
  const id = String(tune.id);
  tune.rv = answerReview(tune.rv || {}, isSuccess, now);
  data.rvlog = logPlayedTune(data.rvlog || {}, dayNumber(now));
  if (data.rvs && !data.rvs.done.includes(id)) data.rvs.done.push(id);
  saveData();
}

export const getDoneIds = () => new Set(getData().rvs?.done || []);

export const getDueDate = (tune) => dueDate(tune, getContext());

export function getStatistics() {
  const log = getData().rvlog || {};
  const today = dayNumber(Date.now());
  return {
    playedToday: log[today] || 0,
    streak: countStreak(log, today),
    trackedCount: getTunes().filter(isTracked).length,
  };
}

/** Pour le bandeau : morceaux à réviser (au plus une séance) et morceaux déjà faits aujourd'hui. */
export function getTodayProgress() {
  const { rvs: session } = getData();
  const isToday = session?.d === dayNumber(Date.now());
  return {
    dueCount: Math.min(countDue(getTunes(), getContext()), getSettings().n),
    doneCount: isToday ? session.done.length : 0,
  };
}
