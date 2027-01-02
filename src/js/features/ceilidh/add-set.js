/** Fenêtre « ＋ Set » : un set déjà joué, un set connu, ou un nouveau. */
import { openDialog } from "../../shared/dom.js";
import { matchesQuery } from "../../bridges/tune.js";
import { KNOWN_SETS, readFigures } from "./model/known-sets.js";
import { listPlayedSets, reuseSet } from "./model/played-sets.js";
import { addSet } from "./model/programs.js";
import { announceReuse, createPlayedRow } from "./played-dialog.js";
import { render } from "./templates.js";

const describeFigures = (figures) => figures.map(({ rhythm, bars }) => `${rhythm} ${bars}`);

/** `onAdd(set)` : enregistre et montre le set ajouté. */
export function openAddSet(program, onAdd) {
  const { refs } = render("add-set");
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  const add = (shape) => {
    close();
    onAdd(addSet(program, shape));
  };
  refs.create.addEventListener("click", () =>
    add({ name: refs.name.value.trim(), figures: readFigures(refs.figures.value) }),
  );

  const draw = () => {
    const query = refs.name.value.trim();
    const isWanted = ({ name }) => !query || matchesQuery(name, query);
    const played = listPlayedSets(program).filter(({ set }) => isWanted(set));
    const known = KNOWN_SETS.filter(isWanted);
    refs.played.replaceChildren(...played.map((one) => createPlayed(one)));
    refs.known.replaceChildren(...known.map((one) => createKnown(one, add)));
    refs.playedTitle.hidden = !played.length;
    refs.knownTitle.hidden = !known.length;
  };
  const createPlayed = (one) =>
    createPlayedRow(
      {
        title: one.set.name,
        program: one.program,
        figures: one.set.figs,
        onChoose() {
          const set = addSet(program, { name: one.set.name, figures: [] });
          announceReuse(reuseSet(program, set, one));
          onAdd(set);
        },
      },
      close,
    );
  refs.name.addEventListener("input", draw);
  draw();
}

function createKnown({ name, figures }, add) {
  const { content, refs } = render("known-set");
  refs.name.textContent = name;
  refs.figures.textContent = describeFigures(figures).join(" · ");
  refs.choose.addEventListener("click", () => add({ name, figures }));
  return content;
}
