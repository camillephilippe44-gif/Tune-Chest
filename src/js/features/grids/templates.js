/** Gabarits des grilles d'accords. */
import { loadTemplates } from "../../shared/dom.js";
import createDialogs from "./create/create.html";
import diagramChoice from "./diagram-choice.html";
import output from "./print/output.html";
import scoreTools from "./editor/score-tools.html";
import drawing from "./drawing/drawing.html";
import editor from "./editor/editor.html";
import editorOptions from "./editor/options.html";
import editorMessages from "./editor/messages.html";
import panels from "./editor/panels/panels.html";
import screen from "./screen/screen.html";
import sheet from "./action-sheet.html";
import viewer from "./full-screen/viewer.html";

export const render = loadTemplates(
  diagramChoice +
    output +
    scoreTools +
    drawing +
    screen +
    viewer +
    createDialogs +
    editor +
    editorOptions +
    editorMessages +
    panels +
    sheet,
);
