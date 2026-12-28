/** Entre deux titres : « Enchaîner + Rémi sur l'intro », ou seulement qui présente. */
import { loadTemplates, setCssVariables } from "../dom.js";
import { splitPresenters } from "./presenters.js";
import html from "./transition.html";

const render = loadTemplates(html);

export const hasTransition = ({ isChained, isOnIntro, speaker, txt, ownText }) =>
  Boolean(isChained || isOnIntro || speaker || txt || ownText);

/**
 * `line` : `{ isChained, isOnIntro, speaker, txt, ownText }` ; `ownText` n'est que pour moi.
 * `getName` rend le nom à écrire pour un musicien ; sa couleur reste celle de son pseudo.
 */
export function createTransition(line, getColor, getName = (name) => name) {
  const row = createPart("div", "transition");
  const presentation = createPresentation(line, getColor, getName);
  if (line.isChained) row.append(render("transition-chain").content);
  if (line.isChained && presentation.length) row.append(createPart("span", "transition-plus", "+"));
  row.append(...presentation);
  if (line.txt) row.append(createNotes("transition-notes", line.txt));
  if (line.ownText) row.append(createNotes("transition-notes is-own", line.ownText));
  return row;
}

/** Texte écrit par une personne : il n'est pas traduit. */
function createNotes(className, text) {
  const notes = createPart("span", className, text);
  notes.translate = false;
  return notes;
}

/** Une pastille par personne, à sa couleur, puis « sur l'intro ». */
function createPresentation({ isOnIntro, speaker }, getColor, getName) {
  const badges = splitPresenters(speaker).map((name) => createBadge(getName(name), getColor(name)));
  if (!isOnIntro) return badges;
  const text = badges.length ? "sur l’intro" : "Présentation sur l’intro";
  return [...badges, createPart("span", "transition-intro", text)];
}

function createBadge(name, color) {
  const badge = createPart("span", "transition-presenter", name);
  badge.translate = false;
  setCssVariables(badge, { "--presenter": color });
  return badge;
}

function createPart(tag, className, text = "") {
  const part = document.createElement(tag);
  part.className = className;
  part.textContent = text;
  return part;
}
