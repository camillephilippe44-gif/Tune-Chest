/** Gabarits des grilles d'accords. */
import { loadTemplates } from "../../shared/dom.js";
import createDialogs from "./create/create.html";
import drawing from "./drawing/drawing.html";
import editor from "./editor/editor.html";
import editorMessages from "./editor/messages.html";
import panels from "./editor/panels/panels.html";
import automatic from "./editor/automatic/automatic.html";
import screen from "./screen/screen.html";
import sheet from "./action-sheet.html";
import viewer from "./full-screen/viewer.html";

export const render = loadTemplates(
  drawing + screen + viewer + createDialogs + editor + editorMessages + panels + automatic + sheet,
);
