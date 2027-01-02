import { loadTemplates } from "../../shared/dom.js";
import discsHtml from "./discs/discs.html";
import lengthCheckHtml from "./length-check/length-check.html";
import resultsHtml from "./results/results.html";
import searchHtml from "./search/search.html";
import versionsHtml from "./versions/versions.html";
import windowHtml from "./window.html";

export const render = loadTemplates(
  [discsHtml, lengthCheckHtml, resultsHtml, searchHtml, versionsHtml, windowHtml].join("\n"),
);
