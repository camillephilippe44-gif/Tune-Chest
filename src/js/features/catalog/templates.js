/** Gabarits du catalogue. */
import { loadTemplates } from "../../shared/dom.js";
import screen from "./catalog.html";
import links from "./links.html";
import selection from "./selection.html";
import openTune from "./open-tune.html";
import sections from "./sections.html";
import source from "./source/source.html";
import tuneRow from "./tune-row.html";

export const render = loadTemplates(
  screen + tuneRow + openTune + sections + links + selection + source,
);
