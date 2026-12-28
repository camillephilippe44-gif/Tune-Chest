/** Gabarits des suites. */
import { loadTemplates } from "../../shared/dom.js";
import dialogs from "./dialogs.html";
import editor from "./editor.html";
import screen from "./screen.html";
import setCard from "./set-card.html";
import toLearn from "./to-learn/to-learn.html";
import viewer from "./viewer.html";

export const render = loadTemplates(screen + editor + setCard + viewer + dialogs + toLearn);

export function createMessage(text) {
  const { message } = render("message").refs;
  message.textContent = text;
  return message;
}
