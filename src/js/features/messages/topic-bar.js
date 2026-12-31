/** Morceau dont on parle dans la conversation : choix, rappel au-dessus du texte, partition. */
import { getTunes } from "../../bridges/common.js";
import { getConversation, pickTune, setConversation } from "../../bridges/messages.js";
import { openFullScore } from "../../bridges/tune.js";
import { isSameTopic, showTopic, writeTopic } from "./topics.js";

/** Longueur acceptée par le serveur, étiquette comprise. */
const MAX_LENGTH = 2000;
let redraw = () => {};

/** Longueur permise pour un message sur ce morceau. */
export const getMaxLength = (topic) => MAX_LENGTH - writeTopic(topic, "").length;

/** `onChange` : la conversation est à relire. */
export function mountTopicBar(refs, onChange) {
  redraw = () => {
    drawBar(refs);
    onChange();
  };
  refs.chooseTopic.addEventListener("click", async () => {
    const entry = await pickTune();
    if (entry) chooseTopic(entry.title);
  });
  refs.closeTopic.addEventListener("click", () => chooseTopic(""));
  refs.openScore.addEventListener("click", () => openFullScore(findScore().id));
  drawBar(refs);
}

/** `topic` vide : toute la conversation. */
export function chooseTopic(topic) {
  setConversation({ ...getConversation(), topic });
  redraw();
}

function drawBar({ topicBar, topic: label, openScore, chooseTopic: button, text }) {
  const { topic = "" } = getConversation();
  topicBar.hidden = !topic;
  button.hidden = Boolean(topic);
  label.textContent = showTopic(topic);
  openScore.hidden = !findScore();
  text.maxLength = getMaxLength(topic);
}

/** Le morceau, s'il est dans mon catalogue avec sa partition. */
function findScore() {
  const { topic } = getConversation();
  if (!topic) return undefined;
  return getTunes().find(
    ({ abc, title, ot: oldTitle }) =>
      abc && [title, oldTitle].some((name) => name && isSameTopic(name, topic)),
  );
}
