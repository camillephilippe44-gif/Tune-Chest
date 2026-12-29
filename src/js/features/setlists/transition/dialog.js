/** Fenêtre « Présentation » : qui parle avant un titre, quoi dire, combien de temps. */
import { findMusicianByFirstName, getMusicianFirstName } from "../../../bridges/band-names.js";
import { openDialog, setCssVariables } from "../../../shared/dom.js";
import { joinPresenters, splitPresenters } from "../../../shared/transition/presenters.js";
import { saveData } from "../../../bridges/common.js";
import { getPresenterColors, listSetlistMusicians } from "../../../bridges/setlists.js";
import { getUsualPresentation, writeSeconds } from "../duration/total.js";
import { render } from "../templates.js";
import { createReminderField } from "./reminder.js";

export function openTransitionDialog({ setlist, item, line, canChain, onClose }) {
  const { refs } = render("transition-dialog");
  const close = openDialog(refs.dialog, onClose);
  const names = listNames(setlist);
  refs.done.addEventListener("click", close);
  refs.title.textContent = line.title;
  if (!canChain) refs.chainRow.remove();
  mountTime();
  bindChoice(refs.isChained, "en");
  bindChoice(refs.isOnIntro, "io");
  refs.notes.value = item.txt || "";
  refs.notes.addEventListener("input", () => write("txt", refs.notes.value));
  mountReminder();
  refs.add.addEventListener("click", addOther);
  refs.other.addEventListener("keydown", ({ key }) => key === "Enter" && addOther());
  drawNames();

  function write(field, value) {
    if (value) item[field] = value;
    else delete item[field];
    saveData();
  }

  function bindChoice(input, field) {
    input.checked = Boolean(item[field]);
    input.addEventListener("change", () => {
      write(field, input.checked ? 1 : "");
      showTime();
    });
  }

  /** En gris, la durée habituelle : elle dépend de ce qu'on a coché. */
  function showTime() {
    const played = { ...line, isChained: item.en, isOnIntro: item.io };
    refs.seconds.placeholder = getUsualPresentation(setlist, played);
  }

  function drawNames() {
    const getColor = getPresenterColors(setlist);
    refs.names.replaceChildren(...names.map((name) => createName(name, getColor)));
  }

  function createName(name, getColor) {
    const { content, refs: row } = render("transition-name");
    const chosen = splitPresenters(item.who);
    const isChosen = chosen.includes(name);
    row.name.textContent = getMusicianFirstName(name);
    row.name.ariaPressed = String(isChosen);
    setCssVariables(row.name, { "--presenter": getColor(name) });
    row.name.addEventListener("click", () => {
      const next = isChosen ? chosen.filter((other) => other !== name) : [...chosen, name];
      write("who", joinPresenters(next));
      drawNames();
    });
    return content;
  }

  /** Quelqu'un qui n'est pas membre du groupe dans l'appli. */
  function addOther() {
    const added = splitPresenters(refs.other.value).map(findMusicianByFirstName);
    refs.other.value = "";
    for (const name of added) if (!names.includes(name)) names.push(name);
    write("who", joinPresenters([...new Set([...splitPresenters(item.who), ...added])]));
    drawNames();
  }

  /** Dans un groupe, chacun a aussi ses rappels à lui. */
  function mountReminder() {
    const isShared = listSetlistMusicians(setlist).length > 0;
    if (isShared) refs.notesLabel.textContent = "Infos pour tout le groupe";
    refs.reminder.replaceWith(isShared ? createReminderField(item) : "");
  }

  function mountTime() {
    showTime();
    refs.seconds.value = item.tr ?? "";
    refs.seconds.addEventListener("input", () => {
      writeSeconds(item, "tr", refs.seconds.value);
      saveData();
    });
  }
}

/** Musiciens du groupe, puis les autres prénoms déjà écrits dans la setlist. */
const listNames = (setlist) => [
  ...new Set([
    ...listSetlistMusicians(setlist),
    ...setlist.items.flatMap(({ who }) => splitPresenters(who)),
  ]),
];
