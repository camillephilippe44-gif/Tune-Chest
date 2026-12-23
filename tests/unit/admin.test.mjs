/** Administration : retours, erreurs, rôles, statistiques (src/js/features/admin/). */
import { app } from "../../src/js/bridges/registry.js";
import assert from "node:assert/strict";
import test from "node:test";
import { listLastDays, toDay } from "../../src/js/features/admin/days.js";
import { chunk, groupErrors } from "../../src/js/features/admin/error-groups.js";
import {
  ALL,
  BUG,
  filterFeedback,
  getKind,
  OPEN,
  toText,
} from "../../src/js/features/admin/feedback-format.js";
import { BLOCKED, buildRole, listRoles } from "../../src/js/features/admin/roles.js";

const feedback = [
  { id: 1, kind: "bug", status: "nouveau", body: "Le son coupe", created_at: "2026-12-01T10:00" },
  { id: 2, kind: "idee", status: "vu", body: "Un thème", created_at: "2026-12-02T10:00" },
  { id: 3, kind: "bug", status: "fait", body: "Réglé", created_at: "2026-12-03T10:00" },
];
const listIds = (list) => list.map(({ id }) => id);

test("les retours se trient par état ou par type", () => {
  assert.deepEqual(listIds(filterFeedback(feedback, OPEN)), [1, 2]);
  assert.deepEqual(listIds(filterFeedback(feedback, ALL)), [1, 2, 3]);
  assert.deepEqual(listIds(filterFeedback(feedback, BUG)), [1, 3]);
  assert.equal(getKind({ kind: "inconnu" }).label, "Autre chose");
});

test("les retours copiés portent leur date, leur version et leur état", () => {
  const text = toText([{ ...feedback[0], app_version: "6.9", device: "iPhone" }]);
  assert.match(text, /^Retours ReelMate \(1\)\n\n#1 · 01\/12\/2026 · Un bug · anonyme · v6\.9/);
  assert.match(text, /iPhone · 🆕 Nouveau\nLe son coupe$/);
});

test("les mêmes erreurs sont regroupées, sans compter deux fois la même personne", () => {
  const error = { msg: "x is null", src: "app.js:1", device: "iPhone", app_version: "tc-v1" };
  const groups = groupErrors([
    { ...error, id: 3, user_id: "a", created_at: "3" },
    { ...error, id: 2, user_id: "a", device: "Mac", created_at: "2" },
    { ...error, id: 1, src: "app.js:9", created_at: "1" },
  ]);
  assert.equal(groups.length, 2);
  assert.deepEqual(listIds(groups[0].errors), [3, 2]);
  assert.deepEqual([groups[0].userCount, groups[0].hasUnknownUsers], [1, false]);
  assert.deepEqual([groups[0].devices, groups[0].latestDate], [["iPhone", "Mac"], "3"]);
  assert.deepEqual([groups[1].userCount, groups[1].hasUnknownUsers], [0, true]);
});

test("une longue liste est découpée en paquets", () => {
  assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.deepEqual(chunk([], 2), []);
});

test("changer un rôle garde les autres", () => {
  const support = { band: true, teaching: true };
  const role = buildRole({ beta: true, plus: true }, { [BLOCKED]: true }, support);
  assert.deepEqual([role.beta, role.plus, role.teach, role.blocked], [true, true, false, true]);
  assert.equal(buildRole({ beta: true }, { beta: false }, support).beta, false);
});

test("un rôle inconnu du serveur n'est ni proposé ni envoyé", () => {
  const support = { band: true, teaching: false };
  assert.ok(!listRoles(support).some(({ name }) => name === "teach"));
  assert.ok(!("teach" in buildRole({ teach: true }, {}, support)));
});

test("les derniers jours traversent les fins de mois", () => {
  const today = new Date(2026, 2, 2, 23, 30);
  assert.equal(toDay(today), "2026-03-02");
  assert.deepEqual(listLastDays(3, today), ["2026-02-28", "2026-03-01", "2026-03-02"]);
});
