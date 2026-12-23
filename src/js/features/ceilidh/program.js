/** Un programme : ses sets, dans l'ordre de la soirée. */
import { addOptions } from "../../shared/dom.js";
import { createSharingBar, openMembers, startSharing } from "../../shared/legacy-sharing.js";
import {
  confirmAction,
  describeError,
  notify,
  saveData,
  showScreen,
  stopPlayback,
} from "../../shared/legacy.js";
import { bindName, createActions, describeMissingTags, refill } from "./actions.js";
import { KNOWN_SETS } from "./model/known-sets.js";
import { addSet, describeFigures, listFigures, listPrograms } from "./model/programs.js";
import { NONE, getOpenProgram, openProgram, state } from "./state.js";
import { render } from "./templates.js";
import { fillTotals } from "./totals.js";

export function drawProgram(redraw) {
  const program = getOpenProgram();
  const { content, refs } = render("program");
  refs.back.addEventListener("click", () => {
    stopPlayback();
    openProgram(NONE);
    redraw();
  });
  refs.sharing.replaceWith(createSharing(program, redraw));
  bindName(refs.name, program);
  refs.summary.textContent = describeProgram(program);
  refs.actions.replaceWith(createActions(program, { filledMessage: "Programme rempli !", redraw }));
  refs.sets.replaceWith(...program.sets.map((set, index) => createSetCard(program, index, redraw)));
  addOptions(
    refs.knownSets,
    KNOWN_SETS.map(({ name }, index) => ({ value: index, label: name })),
  );
  refs.addSet.addEventListener("click", () => {
    addSet(program, refs.knownSets.value);
    saveData();
    redraw();
  });
  showScreen(content);
}

function describeProgram(program) {
  const { figures, bars, complete } = describeFigures(listFigures(program));
  const { length } = program.sets;
  const setCount = `${length} set${length > 1 ? "s" : ""}`;
  return (
    `${setCount} · ${figures} figures · ${bars} mesures · ${complete}/${figures} remplies` +
    describeMissingTags()
  );
}

function createSharing(program, redraw) {
  const showMembers = () =>
    openMembers(program, () => {
      // Le partage quitté, le programme peut avoir disparu de la liste.
      openProgram(listPrograms().indexOf(program));
      redraw();
    });
  return createSharingBar(program, {
    async onStart({ currentTarget: button }) {
      button.disabled = true;
      try {
        if (await startSharing(program)) {
          redraw();
          showMembers();
        }
      } catch (error) {
        notify(describeError(error));
      }
      button.disabled = false;
    },
    onMembers: showMembers,
  });
}

function createSetCard(program, index, redraw) {
  const set = program.sets[index];
  const { content, refs } = render("set-card");
  refs.number.textContent = `${index + 1}. `;
  refs.name.textContent = set.name;
  fillTotals(refs, describeFigures(set.figs));
  refs.figures.textContent = set.figs.map(({ r: rhythm, bars }) => `${rhythm} ${bars}`).join(" · ");
  const saveAndRedraw = () => {
    saveData();
    redraw();
  };
  const move = (shift) => {
    const other = index + shift;
    if (other < 0 || other >= program.sets.length) return;
    [program.sets[index], program.sets[other]] = [program.sets[other], set];
    saveAndRedraw();
  };

  refs.open.addEventListener("click", () => {
    state.set = index;
    redraw();
  });
  refs.fill.addEventListener("click", () => refill(set.figs, "Set rempli !", redraw));
  refs.up.addEventListener("click", () => move(-1));
  refs.down.addEventListener("click", () => move(1));
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Supprimer ce set ?"))) return;
    program.sets.splice(index, 1);
    saveAndRedraw();
  });
  return content;
}
