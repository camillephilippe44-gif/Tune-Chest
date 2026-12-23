/** Liste des programmes. */
import { formatTimeAgo } from "../../shared/dates.js";
import { confirmAction, notify, saveData, showScreen } from "../../bridges/common.js";
import {
  countCeilidhTunes,
  createProgram,
  describeFigures,
  listFigures,
  listPrograms,
} from "./model/programs.js";
import { openProgram } from "./state.js";
import { render } from "./templates.js";
import { fillTotals } from "./totals.js";

export function drawList(redraw) {
  const { content, refs } = render("list");
  const count = countCeilidhTunes();
  const tunes = count > 1 ? "morceaux tagués" : "morceau tagué";
  refs.tuneCount.textContent = `${count} ${tunes} « Céilí ».`;
  if (count) refs.howToTag.remove();
  refs.create.addEventListener("click", () => {
    createProgram(refs.name.value.trim() || `Programme ${listPrograms().length + 1}`);
    saveData();
    openProgram(listPrograms().length - 1);
    redraw();
  });
  content.append(...listPrograms().map((program, index) => createCard(program, index, redraw)));
  showScreen(content);
}

function createCard(program, index, redraw) {
  const { content, refs } = render("program-card");
  const { name, sets, sh: sharing } = program;
  refs.name.textContent = name;
  if (!sharing) refs.isShared.remove();
  if (sharing?.by) {
    refs.shared.textContent = `Partagé · modifié par ${sharing.by} ${formatTimeAgo(sharing.at)}`;
  } else refs.shared.remove();
  refs.sets.textContent = `${sets.length} set${sets.length > 1 ? "s" : ""}`;
  fillTotals(refs, describeFigures(listFigures(program)));
  refs.open.addEventListener("click", () => {
    openProgram(index);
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
