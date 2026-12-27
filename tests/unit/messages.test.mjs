/** Messages : conversations et fil d'une conversation (src/js/features/messages/grouping.js). */
import assert from "node:assert/strict";
import test from "node:test";
import {
  countUnreadFrom,
  groupByMusician,
  mergeThread,
} from "../../src/js/features/messages/grouping.js";

const message = (from, to, day, read = true) => ({
  id: `${from}${to}${day}`,
  from_user: from,
  to_user: to,
  from_pseudo: `pseudo ${from}`,
  created_at: `2026-12-${day}T10:00:00Z`,
  read_at: read ? "lu" : null,
});

test("une conversation par musicien, avec le dernier message et les non lus", () => {
  const messages = [
    message("moi", "bob", "20"),
    message("bob", "moi", "19", false),
    message("zoé", "moi", "18", false),
    message("bob", "moi", "17", false),
    message("moi", "léo", "16", false),
    message("max", "moi", "15", false),
  ];
  const conversations = groupByMusician(messages, "moi", ["max"]);
  assert.deepEqual(
    conversations.map(({ userId, pseudo, unread }) => [userId, pseudo, unread]),
    [
      ["bob", "pseudo bob", 2],
      ["zoé", "pseudo zoé", 1],
      ["léo", "", 0],
    ],
  );
  assert.equal(conversations[0].latest, messages[0]);
});

test("messages et partages sont mêlés par date", () => {
  const shares = [{ id: "s", from_user: "bob", created_at: "2026-12-18T10:00:00Z" }];
  const thread = mergeThread([message("moi", "bob", "17"), message("bob", "moi", "19")], shares);
  assert.deepEqual(
    thread.map(({ isShare }) => isShare),
    [false, true, false],
  );
});

test("seuls les messages reçus et non lus comptent", () => {
  const messages = [message("bob", "moi", "17", false), message("moi", "bob", "18", false)];
  assert.equal(countUnreadFrom(messages, "bob"), 1);
});

test("un message peut parler d'un morceau", async () => {
  const { getTopic, keepTopic, readTopic, summarize, writeTopic } =
    await import("../../src/js/features/messages/topics.js");
  const body = writeTopic("🎵 The Kesh", "Prêt pour ce soir ?\nOui !");
  assert.equal(body, "🎵 #The Kesh\nPrêt pour ce soir ?\nOui !");
  assert.deepEqual(readTopic(body), { topic: "The Kesh", text: "Prêt pour ce soir ?\nOui !" });
  assert.equal(writeTopic("", "Salut"), "Salut");
  assert.deepEqual(readTopic("Salut\n🎵 #Non"), { topic: "", text: "Salut\n🎵 #Non" });
  assert.equal(summarize(writeTopic("Kesh", "Ok")), "🎵 Kesh · Ok");
  const share = { isShare: true, label: "Kesh, The" };
  const items = [{ body }, { body: "Salut" }, share];
  assert.equal(getTopic(items[1]), "");
  assert.deepEqual(keepTopic(items, "The Kesh"), [items[0], share]);
  assert.equal(keepTopic(items, "").length, 3);
});
