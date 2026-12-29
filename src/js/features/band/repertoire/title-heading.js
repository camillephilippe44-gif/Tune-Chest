/** Nom d'un groupe de titres : un rythme, ou une nature (title-order.js). */
import { categoryLabel } from "../../../bridges/setlists.js";
import { render } from "../templates.js";
import { RESERVE } from "./reserve.js";
import { SETS, SONGS, TUNES } from "./title-order.js";

const LABELS = {
  [SETS]: "Suites",
  [SONGS]: "Chansons",
  [TUNES]: "Morceaux",
  [RESERVE]: "En réserve",
};

export function createHeading(group) {
  const { content, refs } = render("title-heading");
  refs.title.textContent = LABELS[group] || describeRhythm(group);
  return content;
}

export function describeRhythm(rhythm) {
  const label = categoryLabel(rhythm);
  return label[0].toUpperCase() + label.slice(1);
}
