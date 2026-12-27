/** Un morceau de la suite dépliée : sa partition, et la façon dont il enchaîne sur le suivant. */
import { displayTitle, findTune, notify } from "../../bridges/common.js";
import { createTuneDiscsButton } from "../../bridges/discography.js";
import { drawClickableScore, drawScore, editExcerpt, openActionSheet } from "../../bridges/sets.js";
import { getHeaders, getMelody, splitLastBar, takeOpening } from "./abc-text.js";
import { fullScores, toggle } from "./card-state.js";
import {
  hasEnding,
  isLastBarKept,
  keepLastBar,
  readEnding,
  resetEnding,
  setExtraBarCount,
  writeEditedEnding,
} from "./ending.js";
import { muteChords, playWholeTune } from "./playback.js";
import { redrawList, saveAndRedraw } from "./redraw.js";
import { isSelecting } from "./selection.js";
import { render } from "./templates.js";

const PADDING = 2;
const FOUR_BARS_PER_LINE = { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: 4 };

export function createSetTune(set, index, position, scoreDrawings) {
  const tune = findTune(set.ids[position]);
  if (!tune) return "";
  const { content, refs } = render("set-tune");
  const key = `${index}:${position}`;
  refs.position.textContent = position + 1;
  refs.title.textContent = displayTitle(tune.title);
  refs.arrow.textContent = fullScores.has(key) ? "▴" : "▾";
  const toggleScore = (event) => {
    if (isSelecting() || event.target.closest(".abcsw")) return;
    toggle(fullScores, key);
    redrawList();
  };
  refs.toggle.addEventListener("click", toggleScore);
  if (fullScores.has(key)) content.append(createTuneDiscsButton(tune));
  if (!tune.abc) {
    for (const element of [refs.play, refs.score, refs.ending]) element.remove();
    return content;
  }
  refs.play.addEventListener("click", () => playWholeTune(tune));
  refs.score.addEventListener("click", toggleScore);
  scoreDrawings.push(() => drawTuneScore(refs.score, tune, fullScores.has(key)));
  fillEnding(refs, set, tune, position === set.ids.length - 1);
  return content;
}

/** `isFull` : la partition entière, où toucher une note la joue ; sinon les premières mesures. */
export function drawTuneScore(element, tune, isFull) {
  element.classList.toggle("is-full", isFull);
  if (isFull) {
    const playedAbc = muteChords(tune, tune.abc);
    drawClickableScore(element, tune.abc, { playedAbc, padding: PADDING });
  } else {
    drawScore(element, takeOpening(tune.abc), { padding: PADDING, wrap: FOUR_BARS_PER_LINE });
  }
}

function fillEnding({ edit, extraBars, reset }, set, tune, isLast) {
  const isChanged = hasEnding(set, tune.id);
  const isKept = !isLast && isLastBarKept(set, tune.id);
  edit.textContent = isLast ? "✏️ Fin" : "✏️ Transition";
  if (isKept) edit.textContent = "✓ Dernière mesure gardée";
  edit.title = isLast
    ? "Modifier la dernière mesure de la suite"
    : "Choisir comment enchaîner sur le morceau suivant (seulement dans cette suite)";
  edit.classList.toggle("p", isChanged);
  edit.classList.toggle("is-kept", isKept);
  edit.addEventListener("click", () => {
    if (isLast) editEnding(set, tune, isLast);
    else chooseTransition(set, tune);
  });

  if (isLast) {
    extraBars.value = readEnding(set, tune.id).extraBars.length;
    extraBars.addEventListener("change", () => addExtraBars(set, tune, Number(extraBars.value)));
  } else {
    extraBars.remove();
  }
  if (!isChanged && !isKept) {
    reset.remove();
    return;
  }
  reset.addEventListener("click", () => {
    resetEnding(set, tune.id);
    saveAndRedraw();
    notify(isKept ? "Choix annulé." : "Fin d’origine rétablie.");
  });
}

/** Garder la mélodie du morceau jusqu'au bout, ou écrire une transition. */
function chooseTransition(set, tune) {
  openActionSheet(`Transition · ${displayTitle(tune.title)}`, [
    {
      label: "✓ Garder la dernière mesure du morceau",
      detail: "Pas de transition : on enchaîne avec la mélodie d’origine.",
      action() {
        keepLastBar(set, tune.id);
        saveAndRedraw();
        notify("✓ Dernière mesure du morceau gardée pour enchaîner.");
      },
    },
    {
      label: "✏️ Écrire une transition",
      detail: "Change la dernière mesure, seulement dans cette suite.",
      action: () => editEnding(set, tune, false),
    },
  ]);
}

function editEnding(set, tune, isLast) {
  const original = splitLastBar(tune.abc);
  if (!original) {
    notify("Fin du morceau introuvable.");
    return;
  }
  const { lastBar, extra } = readEnding(set, tune.id);
  const bar = lastBar || original.bar;
  editExcerpt({
    title: `${isLast ? "Fin" : "Transition"} · ${tune.title}`,
    abc: `${getHeaders(tune.abc)}\n|${bar}|${extra ? `\n${extra}|]` : "]"}`,
    onSave: (abc) => {
      const melody = getMelody(abc);
      if (!melody || !writeEditedEnding(set, tune, melody)) {
        notify("Mesure vide : rien enregistré.");
        return;
      }
      // Rien de changé : c'est aussi un choix.
      if (!isLast && !hasEnding(set, tune.id)) keepLastBar(set, tune.id);
      saveAndRedraw();
      notify("Enregistré dans la suite (le morceau n’est pas modifié).");
    },
  });
}

function addExtraBars(set, tune, count) {
  if (!setExtraBarCount(set, tune, count)) return;
  saveAndRedraw();
  if (!count) {
    notify("Plus de mesure en plus à la fin.");
    return;
  }
  const plural = count > 1 ? "s" : "";
  notify(
    `Fin : ${count} mesure${plural} en plus, affichée${plural} en bleu sur la ligne du dessous.` +
      " Touche « ✏️ Fin » pour les écrire.",
  );
}
