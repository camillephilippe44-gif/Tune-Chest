/**
 * Morceau dont parle un message, écrit au début du texte : « 🎵 #The Kesh », puis le message à la
 * ligne. Les anciennes versions et les notifications montrent simplement ce texte. Calculs purs.
 */
import { normalizeTitle } from "../../core/tunes/titles.js";

const MARK = "🎵 #";
const TAGGED = /^🎵 #(.+)\n([\s\S]+)$/;
/** Sujet d'une réponse à un retour : « Retour n° 4 : Pour l'instant, sur mon… ». */
const FEEDBACK = "Retour n° ";
const FEEDBACK_TOPIC = /^Retour n° (\d+)/;
export const FEEDBACK_START = `${MARK}${FEEDBACK}`;
const EXCERPT_LENGTH = 50;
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

export function nameFeedbackTopic({ id, body }) {
  const text = cleanTopic(body);
  const isCut = text.length > EXCERPT_LENGTH;
  const excerpt = isCut ? `${text.slice(0, EXCERPT_LENGTH).trim()}…` : text;
  return `${FEEDBACK}${id} : ${excerpt}`;
}

/** Numéro du retour dont parle ce sujet, ou 0. */
export const readFeedbackId = (topic) => Number(FEEDBACK_TOPIC.exec(topic)?.[1] || 0);

/** Sujet tel qu'on le montre, avec son symbole. */
export const showTopic = (topic) => `${readFeedbackId(topic) ? "💬" : "🎵"} ${topic}`;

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
  return topic ? `${showTopic(topic)} · ${text}` : text;
}
