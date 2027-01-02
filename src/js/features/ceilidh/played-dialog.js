/** Fenêtre « Déjà joué » : reprendre un set entier ou une figure d'un autre programme. */
import { openDialog, setTextOrRemove } from "../../shared/dom.js";
import { displayTitle, notify } from "../../bridges/common.js";
import { describeItem, describeTimes } from "./model/items.js";
import { getGroup } from "./model/groups.js";
import { render } from "./templates.js";

/** `choices` : `[{ title, program, figures, onChoose }]`, `figures` étant ce que l'on montre. */
export function openPlayed(heading, choices) {
  const { refs } = render("played");
  refs.title.textContent = heading;
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  refs.list.append(...choices.map((choice) => createPlayedRow(choice, close)));
}

export function createPlayedRow({ title, program, figures, onChoose }, close) {
  const { content, refs } = render("played-row");
  refs.title.textContent = title;
  setTextOrRemove(refs.origin, [getGroup(program), program.name].filter(Boolean).join(" · "));
  refs.figures.append(...figures.map(createFigure));
  refs.choose.addEventListener("click", () => {
    close();
    onChoose();
  });
  return content;
}

function createFigure({ r: rhythm, bars, items }) {
  const line = document.createElement("div");
  const tunes = items.flatMap((item) => {
    const tune = describeItem(item);
    return tune ? [`${displayTitle(tune.title)} ${describeTimes(item)}`] : [];
  });
  line.textContent = `${rhythm} ${bars || ""} : ${tunes.join(", ") || "—"}`;
  return line;
}

/** Prévient de ce qui n'a pas été repris, pour ne pas jouer deux fois un morceau. */
export function announceReuse(left) {
  if (!left.length) return;
  const titles = left.map((title) => `« ${displayTitle(title)} »`).join(", ");
  notify(`Déjà dans ce programme, donc à remplacer : ${titles}.`);
}
