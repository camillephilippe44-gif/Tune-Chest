/** Notes du groupe, à lire ; mes notes, à changer sur place. */
import { changeMySet, getMySet } from "../../services/my-sets.js";
import { setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { saveData } from "../../bridges/common.js";
import { render } from "./templates.js";

export function createNotes({ set, song }, { key }) {
  const { content, refs } = render("practice-notes");
  setTextOrRemove(refs.shared, song ? song.notes : set.note);
  refs.own.value = getMySet(key).nt || "";
  refs.own.addEventListener("input", () => {
    changeMySet(key, "nt", refs.own.value.trim() ? refs.own.value : "");
    saveData();
    fitNote(refs.own);
  });
  return content;
}

/** Mes notes en entier, sur une seule ligne tant qu'elles sont vides. */
export function fitNotes(page) {
  page.querySelectorAll(".practice-own-note").forEach(fitNote);
}
function fitNote(field) {
  setCssVariables(field, { "--height": "auto" });
  const borders = field.offsetHeight - field.clientHeight;
  setCssVariables(field, { "--height": `${field.scrollHeight + borders}px` });
}
