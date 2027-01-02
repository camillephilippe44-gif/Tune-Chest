import { loadTemplates } from "../../shared/dom.js";
import screens from "./ceilidh.html";
import dialogs from "./dialogs.html";
import live from "./live/live.html";
import repertoire from "./repertoire.html";

export const render = loadTemplates(screens + dialogs + live + repertoire);
