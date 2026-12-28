/** Gabarits des setlists et du mode Live. */
import { loadTemplates } from "../../shared/dom.js";
import preview from "./preview/preview.html";
import html from "./setlists.html";

export const render = loadTemplates(html + preview);
