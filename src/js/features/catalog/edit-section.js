/** Rubrique « Modifier » : titre, rythme, tonalité, parties, partition. */
import {
  askText,
  confirmAction,
  countPartsAndBars,
  listRhythms,
  normalizeTitle,
  saveData,
  stopPlayback,
  toast,
} from "../../bridges/common.js";
import { editScore } from "../../bridges/tune.js";
import { addOptions, selectValue } from "../../shared/dom.js";
import { setRhythm, writeKeys } from "../../shared/music/abc-fields.js";
import { hasWrittenChords, removeWrittenChords } from "../../shared/music/written-chords.js";
import { isPanelOpen, isSectionOpen, togglePanel } from "./card-state.js";
import { createComposerField } from "./composer-field.js";
import { fillPartKeys } from "./part-keys.js";
import { KEY_NOTES, MODES } from "./labels.js";
import { redrawList } from "./redraw.js";
import { askToRemove } from "./remove-tune.js";
import { renameTune } from "./rename.js";
import { render } from "./templates.js";
import { openSourceWindow } from "./source/source-window.js";
import { createTransposition } from "./transposition.js";
import { UNKNOWN_KEY, splitKey } from "./keys.js";

const PART_COUNTS = [UNKNOWN_KEY, 1, 2, 3, 4, 5, 6, 7, 8].map(String);

export function createEditSection(tune, card) {
  const { content, refs } = render("edit");
  fillTitle(refs, tune);
  // « Infos », affichée juste au-dessus, a déjà ce champ.
  if (isSectionOpen("info", tune)) refs.composer.remove();
  else refs.composer.replaceWith(createComposerField(tune));
  fillShape(refs, tune);
  fillFlags(refs, tune);
  fillPartKeys(refs, tune, (change) => apply(change));
  fillScoreActions(refs, tune, card);
  refs.source.addEventListener("click", () => openSourceWindow(tune));
  refs.copy.addEventListener("click", () => copyForBugReport(tune));
  refs.remove.addEventListener("click", () => askToRemove(tune));
  return content;
}

function apply(change) {
  change();
  saveData();
  stopPlayback();
  redrawList();
}

function fillTitle({ title, oldTitle, oldTitleText }, tune) {
  title.value = tune.title;
  title.addEventListener("change", () => {
    if (renameTune(tune, title.value)) apply(() => {});
    else title.value = tune.title;
  });
  if (tune.ot && normalizeTitle(tune.ot) !== normalizeTitle(tune.title)) {
    oldTitleText.textContent = tune.ot;
  } else {
    oldTitle.remove();
  }
}

function fillShape(refs, tune) {
  const { tonic, mode } = splitKey(tune.key);
  const nameRhythm = (rhythm) => (rhythm === "?" ? "non précisé" : rhythm);
  const nameTonic = (note) => (note === UNKNOWN_KEY ? "—" : note);
  fillChoices(refs.rhythm, [...listRhythms(), "?"], tune.rhythm, nameRhythm);
  fillChoices(refs.tonic, [UNKNOWN_KEY, ...KEY_NOTES], tonic, nameTonic);
  fillChoices(refs.mode, MODES, mode);
  fillChoices(refs.parts, PART_COUNTS, String(tune.parts || UNKNOWN_KEY));
  refs.bars.value = tune.bars || "";

  const setKey = (note, scale) => {
    tune.key = note === UNKNOWN_KEY ? UNKNOWN_KEY : `${note} ${scale}`;
    writeKeys(tune);
  };
  const onChange = (field, change) =>
    field.addEventListener("change", () => apply(() => change(field.value)));
  onChange(refs.rhythm, (rhythm) => setRhythm(tune, rhythm));
  onChange(refs.tonic, (note) => setKey(note, mode));
  onChange(refs.mode, (scale) => setKey(tonic, scale));
  onChange(refs.parts, (count) => (tune.parts = Number(count) || 0));
  onChange(refs.bars, (count) => (tune.bars = Number(count) || 0));
}

/** La valeur actuelle est toujours proposée, même si elle est inhabituelle. */
function fillChoices(select, values, current, getLabel = (value) => value) {
  const all = values.includes(current) ? values : [...values, current];
  addOptions(
    select,
    all.map((value) => ({ value, label: getLabel(value) })),
  );
  selectValue(select, current);
}

/** `priv` : caché aux autres musiciens. `fin` : version validée, donc visible. */
function fillFlags({ isVisible, isValidated }, tune) {
  isVisible.checked = !tune.priv;
  isVisible.addEventListener("change", () => {
    if (isVisible.checked) delete tune.priv;
    else tune.priv = 1;
    saveData();
    redrawList();
    if (tune.priv) toast("🔒 Morceau privé", "Les autres musiciens ne le verront plus");
    else toast("🌍 Visible", "Visible par les autres musiciens");
  });
  isValidated.checked = Boolean(tune.fin);
  isValidated.addEventListener("change", () => {
    if (isValidated.checked) {
      tune.fin = 1;
      delete tune.priv;
    } else {
      delete tune.fin;
    }
    saveData();
    redrawList();
    const detail = "Les autres musiciens la voient dans tes versions validées";
    if (tune.fin) toast("✅ Version validée", detail);
    else toast("Version non validée", "Plus marquée comme validée");
  });
}

function fillScoreActions(refs, tune, card) {
  if (!tune.abc) {
    for (const name of ["scoreActions", "chordActions", "transposition", "abc"]) {
      refs[name].remove();
    }
    return;
  }
  refs.abc.value = tune.abc;
  refs.editScore.addEventListener("click", () => editScore(String(tune.id), card));
  refs.recount.addEventListener("click", () =>
    apply(() => Object.assign(tune, countPartsAndBars(tune.abc))),
  );
  refs.transpose.addEventListener("click", () => {
    togglePanel("transpose", tune);
    redrawList();
  });
  if (isPanelOpen("transpose", tune)) {
    refs.transposition.replaceWith(createTransposition(tune));
  } else {
    refs.transposition.remove();
  }
  if (!hasWrittenChords(tune.abc)) refs.chordActions.remove();
  refs.removeChords.addEventListener("click", () => askToRemoveChords(tune));
}

async function askToRemoveChords(tune) {
  const question =
    `Effacer les accords écrits dans la partition de « ${tune.title} » ?` +
    "\n\nLa grille d’accords n’est pas touchée.";
  if (!(await confirmAction(question))) return;
  apply(() => {
    tune.abc = removeWrittenChords(tune.abc);
    delete tune.chHide;
    delete tune.accOff;
  });
  toast("🧹 Accords effacés de la partition", tune.title);
}

/** Texte à coller dans un message à l'auteur de l'appli. */
async function copyForBugReport({ title, key, rhythm, abc, grid = null, galt = [] }) {
  const text = `TUNECHEST-DEBUG\n${JSON.stringify({ title, key, rhythm, abc, grid, galt })}`;
  try {
    await navigator.clipboard.writeText(text);
    toast("📋 Copié", "Colle-le dans ton message");
  } catch {
    askText("Copie ce texte :", text);
  }
}
