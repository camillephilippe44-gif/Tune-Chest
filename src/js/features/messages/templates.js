/** Gabarits HTML des messages. */
import { loadTemplates } from "../../shared/dom.js";
import html from "./messages.html";
import received from "./received/received.html";
import send from "./send/send.html";

export const render = loadTemplates(html + received + send);
