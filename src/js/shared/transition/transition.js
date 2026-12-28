/** Entre deux titres : « Enchaîner + Rémi sur l'intro », ou seulement qui présente. */
import { loadTemplates, setCssVariables } from "../dom.js";
import { splitPresenters } from "./presenters.js";
import html from "./transition.html";

const render = loadTemplates(html);

export const hasTransition = ({ isChained, isOnIntro, speaker, txt }) =>
  Boolean(isChained || isOnIntro || speaker || txt);

/** `line` : `{ isChained, isOnIntro, speaker, txt }`. */
export function createTransition(line, getColor) {
  const row = createPart("div", "transition");
  const presentation = createPresentation(line, getColor);
  if (line.isChained) row.append(render("transition-chain").content);
  if (line.isChained && presentation.length) row.append(createPart("span", "transition-plus", "+"));
  row.append(...presentation);
  if (line.txt) {
    const notes = createPart("span", "transition-notes", line.txt);
    notes.translate = false;
    row.append(notes);
  }
  return row;
}

/** Une pastille par personne, à sa couleur, puis « sur l'intro ». */
function createPresentation({ isOnIntro, speaker }, getColor) {
  const badges = splitPresenters(speaker).map((name) => createBadge(name, getColor));
  if (!isOnIntro) return badges;
  const text = badges.length ? "sur l’intro" : "Présentation sur l’intro";
  return [...badges, createPart("span", "transition-intro", text)];
}

function createBadge(name, getColor) {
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
