/** Gabarits des setlists et du mode Live. */
import { loadTemplates } from "../../shared/dom.js";
import duration from "./duration/duration.html";
import preview from "./preview/preview.html";
import transition from "./transition/transition.html";
import html from "./setlists.html";

export const render = loadTemplates(html + preview + duration + transition);
