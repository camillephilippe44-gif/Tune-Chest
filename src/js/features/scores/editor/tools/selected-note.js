/** Ligne qui décrit la note choisie : nom, durée, ornements, texte ABC, place dans la partition. */
import { nameLength, toFraction, getUnit } from "../../../../shared/abc/lengths.js";
import { getPitch, hasRoll, isChord, isRest, listHeads } from "../abc/notes.js";
import { namePitch } from "../../../../shared/abc/pitches.js";
import { getSelectedIndex, listSelectedNotes, readSelectedNote } from "../abc/score.js";

export function describeSelectedNote(score) {
  const { abc, notes, selection } = score;
  if (!selection) return ["Aucune note sélectionnée."];
  if (selection.isRange) {
    const count = createElement("b", `${listSelectedNotes(score).length} notes sélectionnées`);
    const tags = selection.isBar ? [createTag("mesure")] : [];
    return [count, " ", ...tags, " · ⌫ pour les supprimer"];
  }
  const text = abc.slice(selection.start, selection.end);
  const note = readSelectedNote(score);
  if (!note) return ["Élément non modifiable ici : ", createElement("code", text)];

  const index = getSelectedIndex(score);
  const place = index >= 0 ? ` · note ${index + 1}/${notes.length}` : "";
  const length = isChord(note) ? [] : [nameLength(toFraction(note.length, getUnit(abc)))];
  const tags = [...listOrnaments(note), ...length].map((name) => createTag(name));
  return [createElement("b", nameNote(note)), " ", ...tags, createTag(text, "notr"), place];
}

function nameNote(note) {
  if (isChord(note)) return listHeads(note).map(nameHead).join(" + ");
  return isRest(note) ? "Silence" : nameHead(note);
}
const nameHead = (head) => namePitch(getPitch(head), head.accidental);

function listOrnaments({ prefix }) {
  return [
    hasRoll(prefix) && "~ roll",
    prefix.includes('"^∿"') && "short roll",
    prefix.includes('"^⎍"') && "down roll",
    prefix.includes("(3") && "³ triplet",
  ].filter(Boolean);
}

function createElement(tagName, text) {
  const element = document.createElement(tagName);
  element.textContent = text;
  return element;
}
function createTag(text, className = "") {
  const tag = createElement("span", text);
  tag.className = `tag ${className}`.trim();
  return tag;
}
