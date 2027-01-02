/** Carte d'une figure : rythme, nombre de mesures, et morceaux qui la remplissent. */
import { isCeilidhTune } from "../../shared/ceilidh-tunes.js";
import { addOptions, setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { confirmAction, displayTitle, notify, saveData } from "../../bridges/common.js";
import { getRhythmColor } from "../../bridges/tune.js";
import { playSets } from "./actions.js";
import { playBeginnings, playScores } from "./play-scores.js";
import { RHYTHMS } from "./model/known-sets.js";
import { fillFigure } from "./model/fill-program.js";
import { describeGridCheck } from "./model/grid-check.js";
import { findPlayedFigures, reuseFigure } from "./model/played-sets.js";
import { changeTimes, describeItem, describeTimes, getItemTune, setRemark } from "./model/items.js";
import { openItemDialog } from "./item-dialog.js";
import { listFigureTunes, countFilledBars } from "./model/programs.js";
import { describePlace, findOtherPlace } from "./model/repeats.js";
import { announceReuse, openPlayed } from "./played-dialog.js";
import { openPicker } from "./picker.js";
import { openMissingOne } from "./missing/one.js";
import { createWatch } from "../../shared/score-view/tune-opening.js";
import { getOpenProgram, state } from "./state.js";
import { createExtras } from "./tune-extras.js";
import { createTempoControl } from "./tempo-control.js";
import { render } from "./templates.js";

/** La figure dure autant que les danseurs le veulent. */
const NO_LENGTH = 0;

/** `onChange` enregistre et redessine. */
export function createFigureCard(set, index, onChange) {
  const figure = set.figs[index];
  const { content, refs } = render("figure");
  setCssVariables(refs.card, { "--rc": getRhythmColor(figure.r) });
  refs.number.textContent = `Fig. ${index + 1}`;
  fillShape(refs, figure, onChange);
  fillState(refs.state, figure);
  refs.tempo.replaceWith(createTempoControl(figure, set.name, saveData));
  const watch = createWatch();
  refs.tunes.replaceWith(
    ...figure.items.flatMap(
      (item) => createTuneRow(figure, item, { number: index + 1, onChange, watch }) || [],
    ),
  );
  refs.add.addEventListener("click", () => openPicker(figure, index + 1, { onClose: onChange }));
  refs.remark.value = figure.n || "";
  refs.remark.addEventListener("change", () => {
    setRemark(figure, refs.remark.value.trim());
    onChange();
  });
  if (!figure.bars) refs.fill.remove();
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
  const tunes = listFigureTunes(figure);
  if (tunes.length < 2) refs.beginnings.remove();
  refs.beginnings.addEventListener("click", () => playBeginnings(refs.beginnings, tunes));
  refs.play.addEventListener("click", () =>
    playSets(refs.play, [{ name: set.name, figs: [figure] }]),
  );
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
  bars.value = figure.bars || "";
  bars.addEventListener("change", () => {
    figure.bars = Math.max(NO_LENGTH, Math.round(Number(bars.value)) || NO_LENGTH);
    onChange();
  });
}

function fillState(element, figure) {
  if (!figure.items.length) {
    element.textContent = "vide";
    return;
  }
  const filled = countFilledBars(figure);
  if (!figure.bars) {
    element.textContent = `${filled} mesures`;
    return;
  }
  const missing = figure.bars - filled;
  element.classList.add(missing ? "is-wrong" : "is-exact");
  const gap = missing > 0 ? `reste ${missing}` : `dépasse de ${-missing}`;
  element.textContent = missing
    ? `⚠ ${filled}/${figure.bars} (${gap})`
    : `✓ ${filled}/${figure.bars}`;
}

/** Rien pour un morceau supprimé du catalogue. */
function createTuneRow(figure, item, { number, onChange, watch }) {
  const tune = describeItem(item);
  if (!tune) return null;
  const { content, refs } = render("figure-tune");
  const isOwned = Boolean(getItemTune(item));
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = isOwned ? describeTune(tune, { hidesTag: true }) : tune.key;
  if (isOwned) {
    refs.missing.remove();
    refs.get.remove();
  }
  setTextOrRemove(refs.remark, item.n);
  setTextOrRemove(refs.gridCheck, describeGridCheck(item));
  if (!item.rv) refs.review.remove();
  const other = findOtherPlace(getOpenProgram(), tune, item);
  setTextOrRemove(refs.repeat, other && `⚠ Déjà dans ${describePlace(other)}`);
  refs.times.textContent = describeTimes(item);
  if (!tune.abc) refs.play.remove();
  refs.play.addEventListener("click", () => playScores(refs.play, [tune.abc]));
  const get = () => openMissingOne(item, { onReplace: replace, onClose: onChange });
  const replace = () => openPicker(figure, number, { onClose: onChange, replaced: item });
  refs.edit.addEventListener("click", () =>
    openItemDialog(item, {
      onClose: onChange,
      onReplace: replace,
      onGet: get,
    }),
  );
  refs.get.addEventListener("click", get);
  refs.extras.replaceWith(isOwned ? createExtras(tune, { watch, onChange }) : "");
  const change = (shift) => {
    changeTimes(item, shift);
    onChange();
  };
  refs.fewer.addEventListener("click", () => change(-1));
  refs.more.addEventListener("click", () => change(1));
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
