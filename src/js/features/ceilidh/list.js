/** Liste des programmes. */
import { setTextOrRemove } from "../../shared/dom.js";
import { formatTimeAgo } from "../../shared/dates.js";
import { getMusicianFirstName } from "../../bridges/band-names.js";
import { confirmAction, notify, saveData, showScreen } from "../../bridges/common.js";
import { createProgram, describeFigures, listFigures, listPrograms } from "./model/programs.js";
import { fillGroupChoice } from "./group-choice.js";
import { getGroup, isInGroup, setGroup } from "./model/groups.js";
import { splitPrograms } from "./model/past-programs.js";
import { getShownGroup, openProgram, showGroup, state } from "./state.js";
import { createTabs } from "./tabs.js";
import { describeStage } from "./review/card.js";
import { render } from "./templates.js";
import { fillTotals } from "./totals.js";

export function drawList(redraw) {
  const { content, refs } = render("list");
  refs.tabs.replaceWith(createTabs(redraw));
  // Les explications ne servent qu'au début.
  if (listPrograms().length) refs.intro.remove();
  const group = getShownGroup();
  fillGroupChoice(refs.group, {
    value: group,
    none: "Tous les groupes",
    onChange(name) {
      showGroup(name);
      redraw();
    },
  });
  refs.create.addEventListener("click", () => {
    const program = createProgram(
      refs.name.value.trim() || `Programme ${listPrograms().length + 1}`,
    );
    setGroup(program, group);
    saveData();
    openProgram(listPrograms().length - 1);
    redraw();
  });
  const shown = listPrograms()
    .filter((program) => isInGroup(program, group))
    .reverse();
  const today = new Date().toLocaleDateString("sv");
  const { current, past } = splitPrograms(shown, today);
  content.append(...current.map((program) => createCard(program, redraw)));
  if (past.length) content.append(createPast(past, redraw));
  showScreen(content);
}

/** Repliés en arrivant ; dépliés, ils le restent en revenant d'un programme. */
function createPast(programs, redraw) {
  const { past, title, cards } = render("past-programs").refs;
  title.textContent = `Anciens céilís (${programs.length})`;
  past.open = state.showsPast;
  past.addEventListener("toggle", () => {
    state.showsPast = past.open;
  });
  cards.append(...programs.map((program) => createCard(program, redraw)));
  return past;
}

function createCard(program, redraw) {
  const { content, refs } = render("program-card");
  const { name, sets, sh: sharing } = program;
  refs.name.textContent = name;
  if (!sharing) refs.isShared.remove();
  if (sharing?.by) {
    const author = getMusicianFirstName(sharing.by);
    refs.shared.textContent = `Partagé · modifié par ${author} ${formatTimeAgo(sharing.at)}`;
  } else refs.shared.remove();
  setTextOrRemove(refs.group, getGroup(program));
  setTextOrRemove(refs.stage, describeStage(program));
  refs.sets.textContent = `${sets.length} set${sets.length > 1 ? "s" : ""}`;
  fillTotals(refs, describeFigures(listFigures(program)));
  refs.open.addEventListener("click", () => {
    openProgram(listPrograms().indexOf(program));
    redraw();
  });
  refs.remove.addEventListener("click", async () => {
    if (await removeProgram(program)) redraw();
  });
  return content;
}

async function removeProgram(program) {
  if (program.sh) {
    notify(
      "Programme partagé : ouvre-le, touche « Membres » puis « Quitter ce partage »" +
        " (ou « Arrêter le partage »), avant de le supprimer.",
    );
    return false;
  }
  if (!(await confirmAction("Supprimer ce programme ?"))) return false;
  const programs = listPrograms();
  programs.splice(programs.indexOf(program), 1);
  saveData();
  return true;
}
