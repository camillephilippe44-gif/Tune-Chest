/** Suite dépliée : écouter, modifier, ranger, partager, et ses morceaux avec leurs transitions. */
import {
  confirmAction,
  createTempoControls,
  getSets,
  notify,
  toast,
} from "../../bridges/common.js";
import { chooseMySheet, createSetAttachments, getSetId } from "../../bridges/sets.js";
import { FREE_GRID, FREE_SCORE } from "../../services/my-practice.js";
import { getMySheet, getSuiteKey } from "../../services/my-scores.js";
import { contextPanel, foldAll } from "./card-state.js";
import { listTunes, shareContexts } from "./category.js";
import { editSet } from "./draft.js";
import { changeDrafts } from "./drafts.js";
import { canBeAccompanied, listScores, openSetTraining } from "./playback.js";
import { redrawList, saveAndRedraw } from "./redraw.js";
import { createSetTune } from "./set-tune.js";
import { shareSet } from "./share.js";
import { render } from "./templates.js";
import { openViewer } from "./viewer.js";
import { describeHidden, describePublished, publishTunes } from "./visibility.js";
import { createRepertoireButtons } from "../../shared/repertoires.js";

export function createDetails(set, index, scoreDrawings) {
  const { details, ...refs } = render("set-details").refs;
  refs.play.addEventListener("click", () => openSetTraining(set));
  fillAccompaniment(refs.chords, set);
  refs.tempo.replaceWith(...createTempoControls(listScores(set)));
  refs.grids.addEventListener("click", () => openViewer(index, "grids"));
  fillFreeSheets(refs.freeSheets, set);
  refs.edit.addEventListener("click", () => editSet(index));
  refs.draft.textContent = set.draft ? "✅ Valider la suite" : "📝 Brouillon";
  refs.draft.classList.toggle("p", Boolean(set.draft));
  refs.draft.addEventListener("click", () => changeDrafts([set], !set.draft));
  refs.share.addEventListener("click", () => shareSet(index));
  refs.remove.addEventListener("click", () => removeSet(index));
  fillContextPanel(refs, set, index);
  refs.tunes.replaceWith(
    ...set.ids.map((_, position) => createSetTune(set, index, position, scoreDrawings)),
  );
  refs.attachments.replaceWith(createSetAttachments(set));
  const hiddenTexts = describeHidden(set, listTunes(set.ids));
  if (hiddenTexts.length) refs.hidden.append(...hiddenTexts);
  else refs.hidden.remove();
  fillFooter(refs, set);
  return details;
}

/** Mes feuilles libres sur la suite entière ; elles se retrouvent dans le Live et Réviser. */
function fillFreeSheets(button, set) {
  const isWritten = [FREE_SCORE, FREE_GRID].some((part) => getMySheet(getSuiteKey(set.uid), part));
  button.textContent = isWritten ? "🎻 Feuilles libres ✓" : "🎻 Feuilles libres";
  button.addEventListener("click", () => {
    const key = getSuiteKey(getSetId(set));
    chooseMySheet(key, { title: set.name, onClose: redrawList });
  });
}

function fillAccompaniment(button, set) {
  if (!canBeAccompanied(set)) {
    button.remove();
    return;
  }
  button.textContent = `🎸${set.accOff ? "🔇" : "🔊"}`;
  button.title = set.accOff
    ? "Accompagnement coupé : touche pour l’entendre"
    : "Accompagnement (grilles et accords) : touche pour le couper";
  button.classList.toggle("is-muted", Boolean(set.accOff));
  button.addEventListener("click", () => {
    set.accOff = !set.accOff;
    saveAndRedraw();
    notify(
      set.accOff
        ? "🎸 Accompagnement coupé pour cette suite"
        : "🎸 Accompagnement activé pour cette suite",
    );
  });
}

function fillContextPanel({ showContexts, contexts }, set, index) {
  const isOpen = contextPanel.index === index;
  showContexts.classList.toggle("p", isOpen);
  showContexts.addEventListener("click", () => {
    contextPanel.index = isOpen ? null : index;
    redrawList();
  });
  if (!isOpen) {
    contexts.remove();
    return;
  }
  const buttons = createRepertoireButtons(set.ctx || [], (chosen, isAdded) => {
    set.ctx = chosen;
    if (isAdded) shareContexts(set);
    saveAndRedraw();
  });
  contexts.replaceChildren(...buttons);
}

async function removeSet(index) {
  const { name } = getSets()[index];
  const isConfirmed = await confirmAction(
    `Supprimer la suite « ${name} » ? Les morceaux ne sont pas supprimés.`,
  );
  if (!isConfirmed) return;
  getSets().splice(index, 1);
  foldAll();
  saveAndRedraw();
}

function fillFooter({ number, isVisible }, set) {
  number.value = set.num || "";
  number.addEventListener("change", () => {
    const value = Math.floor(Number(number.value));
    if (value > 0) set.num = value;
    else delete set.num;
    saveAndRedraw();
  });
  isVisible.checked = !set.priv;
  isVisible.addEventListener("change", () => {
    if (isVisible.checked) delete set.priv;
    else set.priv = 1;
    const published = set.priv ? 0 : publishTunes(listTunes(set.ids));
    saveAndRedraw();
    const detail = describePublished(published) || set.name || "";
    toast(set.priv ? "🔒 Suite privée" : "🌍 Visible", detail);
  });
}
