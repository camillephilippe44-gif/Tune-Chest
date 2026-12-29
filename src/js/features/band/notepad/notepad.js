/**
 * Bloc-notes du groupe : des notes libres, que chaque membre peut écrire et modifier.
 * `band.nts` : `{ id, n: texte, by, at, eb: modifiée par, ea: modifiée le }`.
 */
import { getFirstName } from "../first-names.js";
import { openDialog, setCssVariables } from "../../../shared/dom.js";
import { formatTimeAgo } from "../../../shared/dates.js";
import { saveData } from "../../../bridges/common.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { createRecord, listActive, removeRecord } from "../accounts/records.js";
import { mountRemovedButton } from "../accounts/removed-dialog.js";
import { render } from "../templates.js";

const LISTS = [{ name: "nts", icon: "📝", getAmount: () => null }];

export function openNotepad(band, refresh) {
  const { refs } = render("notepad");
  const close = openDialog(refs.dialog, () => {
    dropEmptyNotes(band);
    refresh();
  });
  refs.band.textContent = band.name;
  refs.close.addEventListener("click", close);
  refs.add.addEventListener("click", () => {
    band.nts.push(createRecord({ n: "" }));
    draw();
    refs.notes.querySelector("textarea").focus();
  });
  draw();

  /** La plus récente d'abord. */
  function draw() {
    const cards = listActive(band.nts)
      .sort((a, b) => getDate(b).localeCompare(getDate(a)))
      .map(createNote);
    refs.notes.replaceChildren(...cards);
    refs.removed.replaceChildren(...mountRemovedButton(band, LISTS, draw));
    for (const text of refs.notes.querySelectorAll("textarea")) fitHeight(text);
  }

  function createNote({ id, n: text }) {
    const { content, refs: parts } = render("notepad-note");
    // Relue à chaque fois : la synchro remplace les objets.
    const find = () => band.nts.find((note) => note.id === id);
    const describe = () => {
      parts.details.textContent = describeNote(find());
    };
    parts.text.value = text;
    parts.text.addEventListener("input", () => {
      const note = find();
      if (!note) return;
      Object.assign(note, { n: parts.text.value, eb: getMyPseudo(), ea: new Date().toISOString() });
      saveData();
      fitHeight(parts.text);
      describe();
    });
    parts.remove.addEventListener("click", () => {
      const note = find();
      if (note?.n.trim()) removeRecord(note);
      else band.nts = band.nts.filter((other) => other !== note);
      saveData();
      draw();
    });
    describe();
    return content;
  }
}

const getDate = ({ ea: changedAt, at }) => changedAt || at || "";
const describeNote = (note) =>
  [getFirstName(note.eb || note.by), formatTimeAgo(getDate(note))].filter(Boolean).join(" · ");

/** Le champ grandit avec son texte. */
function fitHeight(field) {
  setCssVariables(field, { "--height": "auto" });
  setCssVariables(field, { "--height": `${field.scrollHeight + 2}px` });
}

function dropEmptyNotes(band) {
  const written = band.nts.filter(({ n: text }) => text.trim());
  if (written.length === band.nts.length) return;
  band.nts = written;
  saveData();
}
