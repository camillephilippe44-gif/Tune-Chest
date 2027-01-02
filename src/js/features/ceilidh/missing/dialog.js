/** Fenêtre « Morceaux à écouter » : dire lesquels on connaît, puis les ajouter d'un coup. */
import { openDialog } from "../../../shared/dom.js";
import { findTune, stopPlayback, toast } from "../../../bridges/common.js";
import { createDatabaseDownload, hasTuneDatabase } from "../../../bridges/sets.js";
import { listMissing } from "../model/missing-tunes.js";
import { listPrograms } from "../model/programs.js";
import { render } from "../templates.js";
import { addKnownTunes, isKnown } from "./add-known.js";
import { getAnswer } from "./answers.js";
import { createRow } from "./row.js";
import { searchAll } from "./search.js";

const SHOWN_AT_ONCE = 30;

const listLines = () => listMissing(listPrograms(), findTune);

/** Bouton du répertoire ; rien si tous les titres des programmes sont dans les morceaux. */
export function createMissingButton(redraw) {
  const count = listLines().length;
  if (!count) return "";
  const { open } = render("missing-button").refs;
  open.textContent = `🎧 Morceaux à écouter (${count})`;
  open.addEventListener("click", () => openMissing(redraw));
  return open;
}

function openMissing(onClose) {
  const { refs } = render("missing-dialog");
  let isOpen = true;
  const close = openDialog(refs.dialog, () => {
    isOpen = false;
    stopPlayback();
    onClose();
  });
  refs.close.addEventListener("click", close);
  // Ceux que l'on ne connaît pas passent à la fin, pour changer d'avis.
  const isUnknown = ({ id }) => getAnswer(id).known === false;
  const all = listLines();
  const lines = [...all.filter((line) => !isUnknown(line)), ...all.filter(isUnknown)];
  let shownCount = 0;

  refs.more.addEventListener("click", showMore);
  refs.add.addEventListener("click", async () => {
    refs.add.disabled = true;
    const count = await addKnownTunes();
    if (isOpen) close();
    toast(`Morceaux ajoutés : ${count}`, "Dans Mes morceaux et dans les programmes");
  });
  drawCount();
  start();

  async function start() {
    if (await hasTuneDatabase()) showMore();
    else refs.list.replaceChildren(createDatabaseDownload(showFirst));
  }
  function showFirst() {
    refs.list.replaceChildren();
    showMore();
  }

  function showMore() {
    const added = lines.slice(shownCount, shownCount + SHOWN_AT_ONCE);
    shownCount += added.length;
    refs.more.hidden = shownCount >= lines.length;
    const rows = new Map(added.map((line) => [line, createRow(line, drawCount)]));
    refs.list.append(...[...rows.values()].map(({ row }) => row));
    searchAll(added, {
      isOpen: () => isOpen,
      onFound: (line, found) => rows.get(line).show(found),
    });
  }

  function drawCount() {
    const count = lines.filter(isKnown).length;
    refs.add.disabled = !count;
    refs.add.textContent = `＋ Ajouter les morceaux cochés (${count})`;
  }
}
