/** Carte « Céilí » de l'onglet Live : ouvrir un programme tel qu'il est, même incomplet. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { getGroup } from "../model/groups.js";
import { listPrograms } from "../model/programs.js";
import { render } from "../templates.js";
import { openFullScreen } from "./full-screen.js";
import { startCeilidhLive } from "./live.js";

/** Programme choisi, jusqu'à la fermeture de l'appli. */
let chosenId = null;

export function createLauncher() {
  // Le plus récent d'abord, tous groupes compris : certains n'existent que dans Céilí.
  const programs = listPrograms()
    .filter(({ sets }) => sets.length)
    .reverse();
  if (!programs.length) return "";
  const { content, refs } = render("live-launcher");
  addOptions(
    refs.program,
    programs.map((program, index) => ({ value: index, label: describe(program) })),
  );
  selectValue(refs.program, Math.max(0, programs.map(({ id }) => id).indexOf(chosenId)));
  const getSelected = () => programs[Number(refs.program.value)];
  refs.program.addEventListener("change", () => (chosenId = getSelected().id));
  refs.look.addEventListener("click", () => openFullScreen(getSelected()));
  refs.start.addEventListener("click", () => {
    const program = getSelected();
    startCeilidhLive(program, { onLeave: (place) => openFullScreen(program, undefined, place) });
  });
  return content;
}

const describe = (program) => [program.name, getGroup(program)].filter(Boolean).join(" · ");
