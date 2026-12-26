import { loadTemplates } from "../../shared/dom.js";
import optionsHtml from "./options.html";
import windowHtml from "./window.html";

export const render = loadTemplates(`${windowHtml}\n${optionsHtml}`);
