/**
 * Morceau dont parle un message, écrit au début du texte : « 🎵 #The Kesh », puis le message à la
 * ligne. Les anciennes versions et les notifications montrent simplement ce texte. Calculs purs.
 */
import { normalizeTitle } from "../../core/tunes/titles.js";

const MARK = "🎵 #";
const TAGGED = /^🎵 #(.+)\n([\s\S]+)$/;
/** Symbole devant le nom d'un envoi : « 🎵 Titre » pour une chanson. */
const SYMBOLS = /^[^\p{L}\p{N}]+/u;

const cleanTopic = (label) =>
  String(label || "")
    .replace(SYMBOLS, "")
    .replace(/\s+/g, " ")
    .trim();

export function writeTopic(topic, text) {
  const title = cleanTopic(topic);
  return title ? `${MARK}${title}\n${text}` : text;
}

/** `{ topic, text }` ; `topic` est vide si le message ne parle pas d'un morceau. */
export function readTopic(body) {
  const [, topic = "", text = body] = TAGGED.exec(body) || [];
  return { topic, text };
}

/** Morceau d'un message, ou nom d'un envoi. */
export const getTopic = (item) =>
  item.isShare ? cleanTopic(item.label) : readTopic(item.body).topic;

/** Titres écrits sans lettre ni chiffre latin : comparés tels quels. */
const getKey = (topic) => normalizeTitle(topic) || topic;
export const isSameTopic = (first, second) => getKey(first) === getKey(second);

export const keepTopic = (items, topic) =>
  topic ? items.filter((item) => isSameTopic(getTopic(item), topic)) : items;

const ONLY_SMILEYS = /^(?:\p{Extended_Pictographic}[\uFE0F\u200D\p{Emoji_Modifier}]*\s*){1,3}$/u;
/** Un à trois smileys, sans texte : ils s'affichent en grand. */
export const hasOnlySmileys = (text) => ONLY_SMILEYS.test(text);

/** En une ligne, pour la liste des conversations. */
export function summarize(body) {
  const { topic, text } = readTopic(body);
  return topic ? `🎵 ${topic} · ${text}` : text;
}
