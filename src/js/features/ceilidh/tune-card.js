/** Un morceau du répertoire Céilí : durée, parties, partition, et où il est rangé. */
import { forgetCeilidhOnly, isCeilidhOnly, moveToOwnTunes } from "../../shared/ceilidh-tunes.js";
import { openTuneInCatalog } from "../../bridges/catalog.js";
import {
  confirmAction,
  displayTitle,
  refreshNavigation,
  saveData,
  stopPlayback,
  toast,
} from "../../bridges/common.js";
import { openSessionVersions, renderPlayableScore } from "../../bridges/tune.js";
import { playScores } from "./play-scores.js";
import { describeTune } from "./figure-card.js";
import { dropTune, isInPrograms } from "./model/programs.js";
import { render } from "./templates.js";

const MAX_PARTS = 20;
const MAX_BARS = 600;

/** Rend `{ content, drawScore }` ; la partition se dessine une fois la carte affichée. */
export function createTuneCard(tune, { isOpen, onToggle, onChange }) {
  const { content, refs } = render("repertoire-tune");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = `${tune.rhythm} · ${describeTune(tune, { hidesTag: true })}`;
  if (!isCeilidhOnly(tune)) refs.only.remove();
  refs.head.setAttribute("aria-expanded", isOpen);
  refs.head.addEventListener("click", () => {
    stopPlayback();
    onToggle();
  });
  refs.play.addEventListener("click", () => playScores(refs.play, tune.abc ? [tune.abc] : []));
  if (!isOpen) {
    refs.body.remove();
    return { content, drawScore() {} };
  }
  const save = () => {
    saveData();
    onChange();
  };
  fillNumber(refs.parts, tune, { name: "parts", max: MAX_PARTS, save });
  fillNumber(refs.bars, tune, { name: "bars", max: MAX_BARS, save });
  refs.versions.addEventListener("click", () => openSessionVersions(tune.id));
  fillPlace(refs, tune, save);
  return { content, drawScore: () => drawScore(refs.score, tune) };
}

function fillNumber(input, tune, { name, max, save }) {
  input.value = tune[name] || "";
  input.addEventListener("change", () => {
    tune[name] = Math.max(0, Math.min(max, Math.round(Number(input.value)) || 0));
    save();
  });
}

function fillPlace({ move, open, remove }, tune, save) {
  const isOnly = isCeilidhOnly(tune);
  (isOnly ? open : move).remove();
  open.addEventListener("click", () => openTuneInCatalog(tune));
  move.addEventListener("click", () => {
    moveToOwnTunes(tune);
    refreshNavigation();
    save();
    toast("Ajouté à Mes morceaux", displayTitle(tune.title));
  });
  remove.addEventListener("click", async () => {
    if (!isOnly) {
      // Il reste dans Mes morceaux, et dans les programmes.
      tune.kl = false;
      save();
      toast("Retiré du répertoire Céilí", "Il reste dans Mes morceaux");
      return;
    }
    const isUsed = isInPrograms(tune.id);
    const question = isUsed
      ? "Supprimer ce morceau ? Il sera aussi retiré de tes programmes."
      : "Supprimer ce morceau ? Il n’est que dans Céilí.";
    if (!(await confirmAction(question))) return;
    forgetCeilidhOnly(tune);
    dropTune(tune.id);
    save();
  });
}

function drawScore(element, { abc }) {
  if (!abc) {
    element.remove();
    return;
  }
  try {
    renderPlayableScore(element, abc);
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}
