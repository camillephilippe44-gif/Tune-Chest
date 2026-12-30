/** Cours : tri, dates et champs de saisie. Calcul pur, testé par tests/unit/teach.test.mjs. */
import { last } from "../../shared/lists.js";

const RECENT_LESSONS = 30;

export const getToday = () => new Date().toISOString().slice(0, 10);

/** Clé de tri : la date, puis l'heure. */
const getMoment = (lesson) => lesson.d + (lesson.h || "");
const compareMoments = (a, b) => getMoment(a).localeCompare(getMoment(b));

export const listPaths = (lessons) => [
  ...new Set(lessons.map((lesson) => lesson.pc).filter(Boolean)),
];

/** Cours d'un parcours (tous si `path` est vide), du plus récent au plus ancien. */
export const listLessons = (lessons, path) =>
  lessons.filter((lesson) => !path || lesson.pc === path).sort((a, b) => compareMoments(b, a));

export const getLastLessonDay = (lessons) =>
  lessons.map((lesson) => lesson.d).reduce((last, day) => (day > last ? day : last), "");

/**
 * Devoirs : `ok`, fait pour tout le monde ; `by`, dans un atelier, les élèves qui l'ont fait :
 * `{ [identifiant]: pseudo }`. Chacun n'y écrit que le sien, et la synchro les réunit.
 */
export const isTaskDone = ({ ok, by }, myId) => Boolean(ok || by?.[myId]);

export function markTask(task, isDone, student) {
  if (!student) {
    if (isDone) task.ok = 1;
    else delete task.ok;
    return;
  }
  const { [student.id]: _mine, ...others } = task.by || {};
  const by = isDone ? { ...others, [student.id]: student.name } : others;
  if (Object.keys(by).length) task.by = by;
  else delete task.by;
}

export const countHomeworkToDo = (lessons, myId) =>
  lessons.flatMap((lesson) => lesson.hw || []).filter((task) => !isTaskDone(task, myId)).length;

/** Sépare les cours `{ lesson, … }` en « à venir » (le plus proche d'abord) et « passés ». */
export function splitByDate(entries, today) {
  const isUpcoming = ({ lesson }) => lesson.d >= today;
  return {
    upcoming: entries.filter(isUpcoming).sort((a, b) => compareMoments(a.lesson, b.lesson)),
    past: entries
      .filter((entry) => !isUpcoming(entry))
      .sort((a, b) => b.lesson.d.localeCompare(a.lesson.d))
      .slice(0, RECENT_LESSONS),
  };
}

/** Auteur du dernier message d'une question (la question elle-même, ou sa dernière réponse). */
export const getLastMessage = (question) => last(question.re || []) || question;

const splitLines = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** Une ligne par lien : « adresse titre ». L'adresse est complétée par https:// si besoin. */
export function parseLinks(text) {
  return splitLines(text).map((line) => {
    const [, address, label] = line.match(/^(\S+)\s*(.*)$/);
    return { u: /^https?:\/\//.test(address) ? address : `https://${address}`, l: label };
  });
}
export const formatLinks = (links = []) =>
  links.map(({ u: address, l: label }) => (label ? `${address} ${label}` : address)).join("\n");

/** Une ligne par devoir ; un devoir déjà donné garde son état « fait ». */
export const parseHomework = (text, previous = [], createId) =>
  splitLines(text).map(
    (line) => previous.find((task) => task.tx === line) || { id: createId(), tx: line },
  );
export const formatHomework = (tasks = []) => tasks.map((task) => task.tx).join("\n");

/** Recopie les champs saisis dans un cours ou une fiche ; un champ vide est retiré. */
export function updateFields(target, fields) {
  for (const [name, value] of Object.entries(fields)) {
    if (value.length) target[name] = value;
    else delete target[name];
  }
}
