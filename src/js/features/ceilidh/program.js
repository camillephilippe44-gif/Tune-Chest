/** Un programme : ses sets, dans l'ordre de la soirée. */
import { createSharingBar, openMembers, startSharing } from "../../bridges/sharing.js";
import {
  confirmAction,
  describeError,
  notify,
  saveData,
  showScreen,
  stopPlayback,
  toast,
} from "../../bridges/common.js";
import { askWhatIsKnown, bindName, createActions, describeMissingTags } from "./actions.js";
import { openAddSet } from "./add-set.js";
import { createCheck } from "./check.js";
import { fillGroupChoice } from "./group-choice.js";
import { findSharedGroup, shareWithGroup } from "./musicians/group-programs.js";
import { openMusicians } from "./musicians/dialog.js";
import { getGroup, setGroup } from "./model/groups.js";
import { describeFigures, isTimed, listFigures, listPrograms } from "./model/programs.js";
import { NONE, getOpenProgram, openProgram, showGroup, state } from "./state.js";
import { createReviewCard } from "./review/card.js";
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
  refs.review.replaceWith(
    createReviewCard(program, { redraw, onAnswer: () => askWhatIsKnown(program, redraw) }),
  );
  refs.day.value = program.day || "";
  refs.day.addEventListener("change", () => {
    if (refs.day.value) program.day = refs.day.value;
    else delete program.day;
    saveData();
  });
  bindName(refs.name, program);
  refs.summary.textContent = describeProgram(program);
  refs.actions.replaceWith(createActions(program, { filledMessage: "Programme rempli !", redraw }));
  refs.sets.replaceWith(...program.sets.map((set, index) => createSetCard(program, index, redraw)));
  const openSet = (set) => {
    state.set = program.sets.indexOf(set);
    redraw();
  };
  refs.check.replaceWith(createCheck(program, openSet));
  fillGroupChoice(refs.group, {
    value: getGroup(program),
    none: "Groupe à choisir",
    onChange(name) {
      setGroup(program, name);
      showGroup(name);
      saveData();
      redraw();
    },
  });
  const group = getGroup(program);
  if (group) refs.musicians.addEventListener("click", () => openMusicians(group, redraw));
  else refs.musicians.remove();
  refs.addSet.addEventListener("click", () =>
    openAddSet(program, (set) => {
      saveData();
      openSet(set);
    }),
  );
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
  const group = findSharedGroup(program);
  const start = async () => {
    if (group) {
      if (!(await shareWithGroup(program, group))) return;
      toast("👥 Programme partagé avec le groupe", group.name);
      redraw();
    } else if (await startSharing(program)) {
      redraw();
      showMembers();
    }
  };
  return createSharingBar(program, {
    label: group && "👥 Partager avec le groupe",
    async onStart({ currentTarget: button }) {
      button.disabled = true;
      try {
        await start();
      } catch (error) {
        notify(describeError(error));
        redraw();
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
  refs.card.classList.toggle("is-timed", isTimed(set));
  fillTotals(refs, describeFigures(set.figs));
  if (!isTimed(set)) refs.barCount.textContent = "durée libre";
  refs.figures.textContent = set.figs
    .map(({ r: rhythm, bars }) => [rhythm, bars].filter(Boolean).join(" "))
    .join(" · ");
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
  refs.up.addEventListener("click", () => move(-1));
  refs.down.addEventListener("click", () => move(1));
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Supprimer ce set ?"))) return;
    program.sets.splice(index, 1);
    saveAndRedraw();
  });
  return content;
}
