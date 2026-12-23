import { loadTemplates } from "../../../shared/dom.js";
import bubbleHtml from "./gestures/gestures.html";
import shortcutsHtml from "./shortcuts/shortcuts.html";
import textHtml from "./abc-text.html";
import barsHtml from "./tools/bars.html";
import dockHtml from "./tools/dock.html";
import instrumentsHtml from "./tools/instruments.html";
import notesHtml from "./tools/notes.html";
import pitchHtml from "./tools/pitch.html";
import windowHtml from "./window.html";

/** `render("panel-notes")` : copie d'un gabarit et ses éléments marqués `data-ref`. */
export const render = loadTemplates(
  [
    windowHtml,
    dockHtml,
    notesHtml,
    pitchHtml,
    barsHtml,
    instrumentsHtml,
    bubbleHtml,
    shortcutsHtml,
    textHtml,
  ].join("\n"),
);
