/** Carte d'une figure : rythme, nombre de mesures, et morceaux qui la remplissent. */
import { isCeilidhTune } from "../../shared/ceilidh-tunes.js";
import { addOptions, setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { confirmAction, displayTitle, findTune, notify } from "../../bridges/common.js";
import { getRhythmColor } from "../../bridges/tune.js";
import { playFigures, playScores } from "./actions.js";
import { RHYTHMS } from "./model/known-sets.js";
import { fillFigure } from "./model/fill-program.js";
import { findPlayedFigures, reuseFigure } from "./model/played-sets.js";
import { countFilledBars } from "./model/programs.js";
import { describePlace, findOtherPlace } from "./model/repeats.js";
import { announceReuse, openPlayed } from "./played-dialog.js";
import { openPicker } from "./picker.js";
import { getOpenProgram, state } from "./state.js";
import { render } from "./templates.js";

const MAX_TIMES = 8;
const DEFAULT_BARS = 8;

/** `onChange` enregistre et redessine. */
export function createFigureCard(set, index, onChange) {
  const figure = set.figs[index];
  const { content, refs } = render("figure");
  setCssVariables(refs.card, { "--rc": getRhythmColor(figure.r) });
  refs.number.textContent = `Fig. ${index + 1}`;
  fillShape(refs, figure, onChange);
  fillState(refs.state, figure);
  refs.tunes.replaceWith(
    ...figure.items.flatMap((item) => createTuneRow(figure, item, onChange) || []),
  );
  refs.add.addEventListener("click", () => openPicker(figure, index + 1, onChange));
  fillReuse(refs.reuse, figure, index + 1, onChange);
  refs.fill.addEventListener("click", () => {
    const isExact = fillFigure(figure, getOpenProgram(), state.includesOthers);
    onChange();
    notify(
      isExact
        ? "Figure remplie, mesures exactes."
        : "Pas de combinaison exacte avec tes morceaux : la plus proche est proposée" +
            " (ajoute des morceaux de la bonne longueur).",
    );
  });
  refs.play.addEventListener("click", () => playFigures(refs.play, [figure]));
  refs.clear.addEventListener("click", () => {
    figure.items = [];
    onChange();
  });
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Supprimer cette figure ?"))) return;
    set.figs.splice(index, 1);
    onChange();
  });
  return content;
}

/** « ↺ Déjà jouée » : seulement si une figure pareille est dans un autre programme. */
function fillReuse(button, figure, number, onChange) {
  const program = getOpenProgram();
  const played = findPlayedFigures(program, figure);
  if (!played.length) {
    button.remove();
    return;
  }
  button.textContent = `↺ Déjà jouée (${played.length})`;
  const choices = played.map((one) => ({
    title: describePlace(one),
    program: one.program,
    figures: [one.figure],
    onChoose() {
      announceReuse(reuseFigure(program, figure, one));
      onChange();
    },
  }));
  button.addEventListener("click", () =>
    openPlayed(`Fig. ${number} · ${figure.r} ${figure.bars} mesures`, choices),
  );
}

function fillShape({ rhythm, bars }, figure, onChange) {
  addOptions(
    rhythm,
    RHYTHMS.map((name) => ({ value: name, label: name })),
  );
  rhythm.value = figure.r;
  rhythm.addEventListener("change", () => {
    figure.r = rhythm.value;
    onChange();
  });
  bars.value = figure.bars;
  bars.addEventListener("change", () => {
    figure.bars = Math.max(1, Number(bars.value) || DEFAULT_BARS);
    onChange();
  });
}

function fillState(element, figure) {
  if (!figure.items.length) {
    element.textContent = "vide";
    return;
  }
  const filled = countFilledBars(figure);
  const missing = figure.bars - filled;
  element.classList.add(missing ? "is-wrong" : "is-exact");
  const gap = missing > 0 ? `reste ${missing}` : `dépasse de ${-missing}`;
  element.textContent = missing
    ? `⚠ ${filled}/${figure.bars} (${gap})`
    : `✓ ${filled}/${figure.bars}`;
}

/** Rien pour un morceau supprimé du catalogue. */
function createTuneRow(figure, item, onChange) {
  const tune = findTune(item.id);
  if (!tune) return null;
  const { content, refs } = render("figure-tune");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = describeTune(tune);
  const other = findOtherPlace(getOpenProgram(), tune, item);
  setTextOrRemove(refs.repeat, other && `⚠ Déjà dans ${describePlace(other)}`);
  refs.times.textContent = `×${item.k}`;
  refs.play.addEventListener("click", () => playScores(refs.play, tune.abc ? [tune.abc] : []));
  const changeTimes = (shift) => {
    item.k = Math.max(1, Math.min(MAX_TIMES, (item.k || 1) + shift));
    onChange();
  };
  refs.fewer.addEventListener("click", () => changeTimes(-1));
  refs.more.addEventListener("click", () => changeTimes(1));
  refs.remove.addEventListener("click", () => {
    figure.items.splice(figure.items.indexOf(item), 1);
    onChange();
  });
  return content;
}

/** Tonalité et durée. `hidesTag` : là où tous les morceaux sont jouables en céilí. */
export const describeTune = (tune, { hidesTag = false } = {}) =>
  [
    tune.key,
    `${tune.bars || "?"} mes.`,
    tune.parts && `${tune.parts} partie${tune.parts > 1 ? "s" : ""}`,
    !hidesTag && isCeilidhTune(tune) && "💃",
  ]
    .filter(Boolean)
    .join(" · ");
