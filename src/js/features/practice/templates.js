import { loadTemplates } from "../../shared/dom.js";
import page from "./page.html";
import practiceWindow from "./window.html";

export const render = loadTemplates(practiceWindow + page);
