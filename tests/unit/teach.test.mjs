/** Enseignement : cours, liens et devoirs (src/js/features/teach/lessons.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  countHomeworkToDo,
  formatLinks,
  getLastLessonDay,
  getLastMessage,
  listLessons,
  listPaths,
  parseHomework,
  parseLinks,
  splitByDate,
  updateFields,
} from "../../src/js/features/teach/lessons.js";

test("les cours sont rangés du plus récent au plus ancien, heure comprise", () => {
  const lessons = [
    { id: 1, d: "2026-01-02", h: "10:00", pc: "Jigs" },
    { id: 2, d: "2026-01-02", h: "18:00" },
    { id: 3, d: "2026-03-01", pc: "Jigs" },
  ];
  const ids = (list) => list.map((lesson) => lesson.id);
  assert.deepEqual(ids(listLessons(lessons, "")), [3, 2, 1]);
  assert.deepEqual(ids(listLessons(lessons, "Jigs")), [3, 1]);
  assert.deepEqual(listPaths(lessons), ["Jigs"]);
  assert.equal(getLastLessonDay(lessons), "2026-03-01");
  assert.equal(getLastLessonDay([]), "");
});

test("un cours du jour est encore à venir", () => {
  const entries = ["2026-01-01", "2026-02-01", "2026-03-01"].map((d) => ({ lesson: { d } }));
  const { upcoming, past } = splitByDate(entries, "2026-02-01");
  assert.deepEqual(upcoming, [entries[1], entries[2]]);
  assert.deepEqual(past, [entries[0]]);
});

test("un lien par ligne, avec ou sans titre, complété par https://", () => {
  const links = parseLinks(" youtu.be/x  La jig lente \n\nhttp://a.fr\n");
  assert.deepEqual(links, [
    { u: "https://youtu.be/x", l: "La jig lente" },
    { u: "http://a.fr", l: "" },
  ]);
  assert.equal(formatLinks(links), "https://youtu.be/x La jig lente\nhttp://a.fr");
});

test("un devoir déjà fait le reste quand on modifie le cours", () => {
  const done = { id: "a", tx: "Gammes", ok: 1 };
  const homework = parseHomework("Gammes\nReel lent", [done], () => "neuf");
  assert.deepEqual(homework, [done, { id: "neuf", tx: "Reel lent" }]);
  assert.equal(countHomeworkToDo([{ hw: homework }, {}]), 1);
});

test("le dernier message est la dernière réponse, sinon la question", () => {
  assert.equal(getLastMessage({ by: "Ana" }).by, "Ana");
  assert.equal(getLastMessage({ by: "Ana", re: [{ by: "Bob" }, { by: "Zoé" }] }).by, "Zoé");
});

test("un champ vidé est retiré", () => {
  const lesson = { ti: "Avant", tun: ["1"] };
  updateFields(lesson, { ti: "", tun: [], tx: "Texte" });
  assert.deepEqual(lesson, { tx: "Texte" });
});
