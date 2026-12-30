import { loadTemplates } from "../../shared/dom.js";
import choice from "./choice.html";
import content from "./content.html";

export const render = loadTemplates(choice + content);
