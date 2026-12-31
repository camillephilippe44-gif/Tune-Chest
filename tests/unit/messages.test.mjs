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

test("message corrigé : la demande faite au serveur, et l'explication s'il n'est pas prêt", async () => {
  const { editMessage } = await import("../../src/js/features/messages/store.js");
  const { setAccount } = await import("../../src/js/services/account.js");
  setAccount({ at: "JETON", rt: "R1", uid: "moi", exp: Date.now() + 3600e3 });
  const asked = [];
  let answer = { ok: true, status: 204, text: async () => "" };
  globalThis.fetch = async (address, { method, body }) => {
    asked.push([address.split("/rest/v1/")[1], method, JSON.parse(body)]);
    return answer;
  };
  await editMessage("m1", "Salut !");
  const sent = { message_id: "m1", new_body: "Salut !" };
  assert.deepEqual(asked, [["rpc/tc_edit_message", "POST", sent]]);
  const missing = JSON.stringify({ code: "PGRST202", message: "Could not find the function" });
  answer = { ok: false, status: 404, text: async () => missing };
  await assert.rejects(editMessage("m1", "Salut !"), /ne permet pas encore/);
});

test("seuls un à trois smileys s'affichent en grand", async () => {
  const { hasOnlySmileys } = await import("../../src/js/features/messages/topics.js");
  for (const text of ["👍", "❤️", "🎻🎸 🥁", "👍🏽"]) assert.equal(hasOnlySmileys(text), true, text);
  for (const text of ["Ok 👍", "👍👍👍👍", "12", ""])
    assert.equal(hasOnlySmileys(text), false, text);
});

test("une réaction fait redessiner la conversation", async () => {
  const { createThreadKey } = await import("../../src/js/features/messages/grouping.js");
  const received = message("bob", "moi", "17");
  const before = createThreadKey("", [received]);
  assert.equal(createThreadKey("", [{ ...received }]), before);
  assert.notEqual(createThreadKey("", [{ ...received, reaction: "👍" }]), before);
});

test("une réponse à un retour porte son numéro et ses premiers mots", async () => {
  const { nameFeedbackTopic, readFeedbackId, readTopic, showTopic, writeTopic } =
    await import("../../src/js/features/messages/topics.js");
  const topic = nameFeedbackTopic({
    id: 14,
    body: "Hello,\nsur mon ordinateur Mac " + "x".repeat(80),
  });
  assert.match(topic, /^Retour n° 14 : Hello, sur mon ordinateur Mac x+…$/);
  assert.equal(readTopic(writeTopic(topic, "Merci !\nÀ bientôt")).topic, topic);
  assert.equal(readFeedbackId(topic), 14);
  assert.equal(readFeedbackId("Retour au pays"), 0);
  assert.match(showTopic(topic), /^💬 /);
  assert.equal(showTopic("The Kesh"), "🎵 The Kesh");
});
