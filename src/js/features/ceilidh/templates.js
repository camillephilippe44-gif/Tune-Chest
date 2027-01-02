import { loadTemplates } from "../../shared/dom.js";
import screens from "./ceilidh.html";
import dialogs from "./dialogs.html";
import known from "./known/known.html";
import live from "./live/live.html";
import missing from "./missing/missing.html";
import musicians from "./musicians/musicians.html";
import repertoire from "./repertoire.html";
import review from "./review/review.html";

export const render = loadTemplates(
  screens + dialogs + known + live + missing + musicians + repertoire + review,
);
