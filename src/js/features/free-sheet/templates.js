import { loadTemplates } from "../../shared/dom.js";
import addHtml from "./panels/add.html";
import barHtml from "./panels/bar.html";
import elementHtml from "./panels/element.html";
import spanHtml from "./panels/span.html";
import ownershipHtml from "./ownership/ownership.html";
import comparisonHtml from "./comparison/comparison.html";
import sheetHtml from "./sheet.html";
import windowHtml from "./window.html";

/** `render("bars")` : copie d'un gabarit et ses éléments marqués `data-ref`. */
export const render = loadTemplates(
  [
    sheetHtml,
    windowHtml,
    ownershipHtml,
    comparisonHtml,
    addHtml,
    barHtml,
    elementHtml,
    spanHtml,
  ].join("\n"),
);
