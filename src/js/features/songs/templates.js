import { loadTemplates } from "../../shared/dom.js";
import dialogs from "./dialogs.html";
import editor from "./editor/editor.html";
import find from "./find/find.html";
import live from "./live/live.html";
import print from "./print/print.html";
import score from "./score/score.html";
import songs from "./songs.html";
import view from "./view/view.html";

export const render = loadTemplates(
  [songs, find, dialogs, view, print, editor, live, score].join("\n"),
);
