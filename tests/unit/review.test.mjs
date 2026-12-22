/** Révision espacée (src/js/features/review/schedule.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  answerReview,
  countDue,
  countStreak,
  DAY_MS,
  dayNumber,
  dueDate,
  explainReview,
  isTracked,
  logPlayedTune,
  pickSession,
} from "../../src/js/features/review/schedule.js";

const now = new Date(2026, 5, 15, 12).getTime();
const context = { settings: { n: 4, age: 20 }, startedAt: now - 100 * DAY_MS, now };
const daysAgo = (days) => now - days * DAY_MS;
const learning = (id, rv) => ({ id, learn: true, rv });
const known = (id, days, lvl = 2) => ({ id, lvl, rv: { n: 9, l: daysAgo(days) } });

test("suit les morceaux à apprendre ou connus, jamais les brouillons", () => {
  assert.ok(isTracked({ learn: true }));
  assert.ok(isTracked({ lvl: "1" }));
  assert.ok(!isTracked({ lvl: -1 }));
  assert.ok(!isTracked({ learn: true, draft: true }));
});

test("un morceau en apprentissage revient de plus en plus tard", () => {
  assert.equal(dueDate(learning(1), context), now);
  assert.equal(dueDate(learning(1, { n: 1, l: now }), context), now + DAY_MS);
  assert.equal(dueDate(learning(1, { n: 5, l: now }), context), now + 5 * DAY_MS);
  assert.equal(dueDate(learning(1, { n: 50, l: now }), context), now + 13 * DAY_MS);
});

test("un morceau connu revient selon son niveau", () => {
  assert.equal(dueDate(known(1, 0, 1), context), now + 12 * DAY_MS);
  assert.equal(dueDate(known(1, 0, 2), context), now + 20 * DAY_MS);
  assert.equal(dueDate(known(1, 0, 3), context), now + 28 * DAY_MS);
});

test("la séance mêle apprentissage (moitié au plus) et morceaux connus, puis complète", () => {
  const toLearn = [1, 2, 3].map((id) => learning(id));
  const ids = (tunes) => tunes.map((tune) => tune.id);
  assert.deepEqual(
    ids(pickSession([...toLearn, known(4, 30), known(5, 40)], context)),
    [1, 2, 5, 4],
  );
  assert.deepEqual(ids(pickSession([...toLearn, known(4, 1)], context)), [1, 2, 3]);
  assert.deepEqual(ids(pickSession([...toLearn, known(4, 1)], context, true)), [1, 2, 4, 3]);
  assert.equal(countDue([...toLearn, known(4, 1), known(5, 40)], context), 4);
});

test("réussir avance d'un cran, rater recule de deux", () => {
  assert.deepEqual(answerReview({ n: 3 }, true, now), { n: 4, l: now });
  assert.deepEqual(answerReview({ n: 3 }, false, now), { n: 1, l: now - DAY_MS / 2 });
  assert.equal(answerReview({}, false, now).n, 0);
});

test("compte les jours de suite, même si l'on n'a pas encore joué aujourd'hui", () => {
  const today = dayNumber(now);
  const log = { [today - 1]: 2, [today - 2]: 1, [today - 4]: 1 };
  assert.equal(countStreak(log, today), 2);
  assert.equal(countStreak(logPlayedTune(log, today), today), 3);
  assert.equal(countStreak({}, today), 0);
});

test("le journal garde 60 jours", () => {
  const log = Object.fromEntries(Array.from({ length: 60 }, (_, index) => [1000 + index, 1]));
  const updated = logPlayedTune(log, 1060);
  assert.equal(Object.keys(updated).length, 60);
  assert.equal(updated[1000], undefined);
});

test("explique pourquoi un morceau est proposé", () => {
  assert.equal(explainReview(learning(1), now), "📚 en apprentissage · première fois");
  assert.equal(explainReview(learning(1, { n: 2 }), now), "📚 en apprentissage · 3e révision");
  assert.equal(explainReview({ lvl: 1 }, now), "pas encore révisé ici");
  assert.equal(explainReview(known(1, 1), now), "pas joué depuis 1 jour");
});
