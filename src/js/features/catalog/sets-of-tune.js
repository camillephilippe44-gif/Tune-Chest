/** Suites où se trouve le morceau, et ajout du morceau à une suite. */
import {
  addTuneContexts,
  changeSetTunes,
  getSets,
  notify,
  openSet,
  saveData,
} from "../../bridges/common.js";
import { getSetCategoryLabel } from "../../bridges/tune.js";
import { addOptions } from "../../shared/dom.js";
import { closePanel } from "./card-state.js";
import { redrawList } from "./redraw.js";
import { render } from "./templates.js";

const NEW_SET = "new";
const LAST = 1e9;

const contains = (set, tune) => set.ids.some((id) => String(id) === String(tune.id));

/** « 📑 Dans ta suite : … » */
export function createSetLine(tune) {
  const { content, refs } = render("in-sets");
  const found = getSets()
    .map((set, index) => ({ set, index }))
    .filter(({ set }) => contains(set, tune))
    .sort(
      (a, b) => (a.set.num || LAST) - (b.set.num || LAST) || a.set.name.localeCompare(b.set.name),
    );
  refs.line.textContent = `📑 ${describeCount(found.length)}`;
  refs.line.append(...found.map(({ set, index }) => createSetButton(set, index)));
  return content;
}

function describeCount(count) {
  if (!count) return "Dans aucune de tes suites";
  return count > 1 ? "Dans tes suites :" : "Dans ta suite :";
}

function createSetButton(set, index) {
  const { button, number, name } = render("in-set").refs;
  if (set.num) {
    number.textContent = `n° ${set.num}`;
    number.after(" ");
  } else {
    number.remove();
  }
  name.textContent = set.name;
  button.addEventListener("click", () => openSet(index));
  return button;
}

/** Liste des suites et bouton OK, pour y ajouter le morceau. */
export function createSetChoice(tune) {
  const { content, refs } = render("set-choice");
  addOptions(refs.sets, [
    { value: NEW_SET, label: "🆕 Nouvelle suite" },
    ...getSets().map((set, index) => ({
      value: index,
      label: `${set.name} · ${getSetCategoryLabel(set)}`,
    })),
  ]);
  refs.confirm.addEventListener("click", () => {
    const { value } = refs.sets;
    const isAdded = value === NEW_SET ? createSet(tune) : addToSet(tune, getSets()[value]);
    if (!isAdded) return;
    saveData();
    closePanel("set");
    redrawList();
  });
  return content;
}

function createSet(tune) {
  const category = tune.rhythm === "?" ? "medley" : tune.rhythm;
  const name = tune.title;
  getSets().push({ name, ids: [String(tune.id)], cat: category, t: Date.now() });
  notify("Suite créée avec ce morceau.");
  return true;
}

function addToSet(tune, set) {
  if (contains(set, tune)) {
    notify("Déjà dans cette suite.");
    return false;
  }
  changeSetTunes(set, [...set.ids, String(tune.id)]);
  addTuneContexts({ ids: [tune.id], ctx: set.ctx });
  notify(`Ajouté à « ${set.name} ».`);
  return true;
}
