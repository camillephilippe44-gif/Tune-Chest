/** Entre deux titres : « ↳ Enchaîner + Rémi », ou seulement qui présente. */
import { setCssVariables } from "../dom.js";
import { splitPresenters } from "./presenters.js";

const ARROW = "↳";

export const hasTransition = ({ isChained, speaker, txt }) => Boolean(isChained || speaker || txt);

/** À lire seulement. `line` : `{ isChained, speaker, txt }`. */
export function createTransition(line, getColor) {
  const row = createPart("div", "transition");
  if (line.isChained) row.append(createChainLabel());
  if (line.isChained && line.speaker) row.append(createPart("span", "transition-plus", "+"));
  row.append(...createPresenters(line, getColor));
  return row;
}

export function createChainLabel(text = "Enchaîner") {
  const label = createPart("span", "transition-chain");
  label.append(createPart("span", "transition-arrow", ARROW));
  if (text) label.append(createPart("span", "", text));
  return label;
}

/** Une pastille par personne, à sa couleur, puis les infos. */
export function createPresenters({ speaker, txt }, getColor) {
  const badges = splitPresenters(speaker).map((name) => createPresenterBadge(name, getColor));
  if (!txt) return badges;
  const notes = createPart("span", "transition-notes", txt);
  notes.translate = false;
  return [...badges, notes];
}

function createPresenterBadge(name, getColor) {
  const badge = createPart("span", "transition-presenter", name);
  badge.translate = false;
  setCssVariables(badge, { "--presenter": getColor(name) });
  return badge;
}

function createPart(tag, className, text = "") {
  const part = document.createElement(tag);
  part.className = className;
  part.textContent = text;
  return part;
}
