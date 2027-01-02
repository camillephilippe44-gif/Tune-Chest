/** Fenêtre « Je connais ? » : écouter chaque morceau d'un programme et dire si on le connaît. */
import { getMusicianFirstName, loadNamesOfPseudos } from "../../../bridges/band-names.js";
import { findTune, refreshNavigation, saveData, stopPlayback } from "../../../bridges/common.js";
import { createDatabaseDownload, hasTuneDatabase } from "../../../bridges/sets.js";
import { fetchMyPseudo } from "../../../bridges/sharing.js";
import { openDialog } from "../../../shared/dom.js";
import { searchAll } from "../missing/search.js";
import {
  adoptAnswers,
  getOwnAnswer,
  KNOWN,
  LEARNING,
  listKnowledge,
  listOtherAnswers,
  setOwnAnswer,
  UNKNOWN,
} from "../model/knowledge.js";
import { listMissing } from "../model/missing-tunes.js";
import { listPrograms } from "../model/programs.js";
import { createWatch } from "../../../shared/score-view/tune-opening.js";
import { getOpenProgram } from "../state.js";
import { render } from "../templates.js";
import { keepKnown } from "./keep-known.js";
import { createRow } from "./row.js";

/** `part` : le programme, ou un seul set ; `onReplace` reçoit la ligne et va à la figure. */
export async function openKnown(part, { onReplace, onClose }) {
  const pseudo = await fetchMyPseudo().catch(() => "");
  const program = getOpenProgram();
  const { refs } = render("known-dialog");
  let isOpen = true;
  const close = openDialog(refs.dialog, () => {
    isOpen = false;
    stopPlayback();
    onClose();
  });
  refs.close.addEventListener("click", close);
  const groups = listKnowledge(part);
  const all = groups.flatMap(({ lines }) => lines);
  const others = listPrograms().filter((other) => other !== program);
  adoptAnswers(program, others, listKeys(all), pseudo);
  const watch = createWatch();
  const rows = new Map();
  // Se tromper de bouton ne laisse rien dans Mes morceaux.
  const undoKept = new Map();
  const isUnanswered = ({ key }) => getOwnAnswer(program, key, pseudo) === undefined;

  /** Toucher de nouveau la même réponse l'enlève. */
  function answer(line, given) {
    const isSame = getOwnAnswer(program, line.key, pseudo) === given;
    setOwnAnswer(program, line.key, pseudo, isSame ? undefined : given);
    undoKept.get(line.key)?.();
    undoKept.delete(line.key);
    if (given === KNOWN && !isSame) keep([line]);
    saveData();
    refreshNavigation();
    drawAnswers();
  }

  function keep(lines) {
    for (const line of lines) {
      const undo = keepKnown(line);
      if (undo) undoKept.set(line.key, undo);
    }
  }

  function drawAnswers() {
    for (const line of all) {
      const given = listOtherAnswers(program, line.key, pseudo);
      const write = (mark, names) =>
        names.length ? `${mark} ${names.map(getMusicianFirstName).join(", ")}` : "";
      rows
        .get(line.key)
        .showAnswer(
          getOwnAnswer(program, line.key, pseudo),
          [write("✓", given[KNOWN]), write("🌱", given[LEARNING]), write("✕", given[UNKNOWN])]
            .filter(Boolean)
            .join(" · "),
        );
    }
    const waiting = all.filter(isUnanswered).length;
    const count = (wanted) =>
      all.filter(({ key }) => getOwnAnswer(program, key, pseudo) === wanted).length;
    refs.count.textContent = [
      `${all.length} morceaux`,
      `à répondre : ${waiting}`,
      `j’apprends : ${count(LEARNING)}`,
      `pas connus : ${count(UNKNOWN)}`,
      undoKept.size && `rangés dans Mes morceaux : ${undoKept.size}`,
    ]
      .filter(Boolean)
      .join(" · ");
    refs.end.hidden = !waiting;
  }

  for (const { rhythm, lines } of groups) {
    const { refs: heading } = render("known-rhythm");
    heading.rhythm.textContent = `${rhythm} (${lines.length})`;
    refs.list.append(heading.rhythm);
    for (const line of lines) {
      const row = createRow(line, {
        watch,
        onAnswer: (given) => answer(line, given),
        onReplace() {
          close();
          onReplace(line);
        },
      });
      rows.set(line.key, row);
      refs.list.append(row.element);
    }
  }
  refs.all.addEventListener("click", () => {
    const lines = all.filter(isUnanswered);
    for (const { key } of lines) setOwnAnswer(program, key, pseudo, KNOWN);
    keep(lines);
    saveData();
    refreshNavigation();
    drawAnswers();
  });
  drawAnswers();
  listenToTitles();
  if (await loadNamesOfPseudos(listPseudos(program)).catch(() => false)) drawAnswers();

  /** Titres sans partition : l'air est cherché dans les bases, pour l'écouter quand même. */
  async function listenToTitles() {
    const titles = all.filter(({ item }) => !findTune(item.id));
    if (!titles.length) return;
    if (!(await hasTuneDatabase())) {
      refs.download.replaceChildren(
        createDatabaseDownload(() => {
          refs.download.replaceChildren();
          listenToTitles();
        }),
      );
      return;
    }
    const wanted = listMissing([part], findTune);
    searchAll(wanted, {
      isOpen: () => isOpen,
      onFound({ items }, { records, index }) {
        const line = titles.find(({ item }) => items.includes(item));
        if (line) rows.get(line.key).showFound(records[index]);
      },
    });
  }
}

const listKeys = (lines) => lines.map(({ key }) => key);
const listPseudos = ({ kn: answers = {} }) => [
  ...new Set(Object.values(answers).flatMap((given) => Object.keys(given))),
];
