/** Invitation à une setlist ou à un programme : que faire des morceaux que l'on n'a pas ? */
import { openDialog } from "../../shared/dom.js";
import { CEILIDH } from "./kinds.js";
import { render } from "./templates.js";

export const KEEP_ALL = "all";
const KEEP_THERE = "only";

const WORDS = {
  setlist: {
    start: "La setlist",
    place: "la setlist",
    note:
      "Dans les deux cas, la setlist, ses partitions et la grille commune s’affichent en entier " +
      "(Live compris). Tu pourras importer un morceau plus tard.",
  },
  ceilidh: {
    start: "Le programme céilí",
    place: "le programme",
    note:
      "Dans les deux cas, le programme et ses partitions s’affichent en entier. " +
      "Tu pourras importer un morceau plus tard.",
  },
};

/** Rend `KEEP_ALL`, `KEEP_THERE`, ou `null` si la personne renonce. */
export function askWhatToDo(kind, { name, pool }, invitation, missing) {
  const words = kind === CEILIDH ? WORDS.ceilidh : WORDS.setlist;
  const tuneCount = Object.keys(pool?.t || {}).length;
  return new Promise((resolve) => {
    const { refs } = render("join");
    let answer = null;
    const close = openDialog(refs.dialog, () => resolve(answer));
    const choose = (choice) => () => {
      answer = choice;
      close();
    };
    const title = name || invitation.shared_docs?.title || "Setlist";
    refs.title.textContent = `👥 Rejoindre « ${title} »`;
    refs.summary.textContent =
      `Invitation de ${invitation.invited_by || "?"}. ${words.start} contient ` +
      `${describeCount(tuneCount, missing.length)}.`;
    refs.keepThere.textContent = `👁 Les garder seulement dans ${words.place}`;
    refs.note.textContent = words.note;
    (missing.length ? refs.joinRow : refs.choice).remove();
    refs.addAll.addEventListener("click", choose(KEEP_ALL));
    refs.keepThere.addEventListener("click", choose(KEEP_THERE));
    refs.join.addEventListener("click", choose(KEEP_THERE));
    refs.cancel.addEventListener("click", close);
  });
}

function describeCount(tuneCount, missingCount) {
  const tunes = `${tuneCount} morceau${tuneCount > 1 ? "x" : ""}`;
  if (!missingCount) return `${tunes}, que tu as déjà tous`;
  return `${tunes}, dont ${missingCount} que tu n’as pas dans Mes morceaux`;
}
