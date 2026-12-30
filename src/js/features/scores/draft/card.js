/** Carte proposée à la réouverture de l'appli, quand une partition n'a pas été enregistrée. */
import { loadTemplates } from "../../../shared/dom.js";
import {
  confirmAction,
  displayTitle,
  findTune,
  getActiveTab,
  getScreenRoot,
  getTunes,
  notify,
  openTab,
  refreshNavigation,
  saveData,
  toast,
} from "../../../bridges/common.js";
import { saveFreeScore, saveSongScore } from "../../../bridges/scores.js";
import { parseTune, recomputeStats } from "../../../bridges/tune.js";
import { readChangedFields } from "../../../shared/music/abc-fields.js";
import { correctScore } from "../../../shared/music/corrections.js";
import { openScoreEditor } from "../editor/window.js";
import html from "./draft.html";
import { deleteDraft, readDraft } from "./storage.js";

const render = loadTemplates(html);
const NO_TITLE = "Sans titre";

const redrawScreen = () => openTab(getActiveTab());

/** Pose la carte en haut de l'écran, s'il y a un brouillon. */
export function showDraftCard() {
  const draft = readDraft();
  if (!draft?.abc) return;
  const { content, refs } = render("draft-card");
  const date = new Date(draft.ts || Date.now()).toLocaleString("fr-FR");
  refs.description.textContent = `« ${draft.title || NO_TITLE} » · modifiée le ${date}`;
  refs.resume.addEventListener("click", () => resume(draft));
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Supprimer ce brouillon ?"))) return;
    deleteDraft();
    redrawScreen();
  });
  getScreenRoot().prepend(content);
}

function resume(draft) {
  if (draft.k === "tune") resumeCorrection(draft);
  else if (draft.k === "song") resumeSongScore(draft);
  else if (draft.k === "free") resumeFreeScore(draft);
  else resumeNewTune(draft);
}

function resumeCorrection({ tid: tuneId, abc }) {
  const tune = findTune(tuneId);
  if (!tune) {
    notify("Le morceau d’origine n’existe plus.");
    deleteDraft();
    redrawScreen();
    return;
  }
  const onSave = (corrected) => {
    const former = tune.abc;
    correctScore(tune, corrected);
    readChangedFields(tune, former);
    recomputeStats(tune);
    saveData();
    redrawScreen();
    notify("Partition corrigée.");
  };
  openScoreEditor(null, { title: tune.title, abc, dk: "tune", tid: tune.id, resume: true, onSave });
}

/** Mélodie d'une chanson. */
function resumeSongScore({ title, tid: songId, abc }) {
  const onSave = (written) => {
    saveSongScore(songId, written);
    redrawScreen();
  };
  openScoreEditor(null, {
    title,
    abc,
    dk: "song",
    tid: songId,
    resume: true,
    blank: true,
    onSave,
  });
}

/** Portée d'une partition libre (features/free-sheet/). */
function resumeFreeScore({ title, tid: place, abc }) {
  const onSave = (written) => {
    if (saveFreeScore(place, written)) notify("Partition libre enregistrée.");
    else notify("Cette partition libre n’existe plus.");
    redrawScreen();
  };
  openScoreEditor(null, {
    title,
    abc,
    dk: "free",
    tid: place,
    resume: true,
    blank: true,
    fillsRests: true,
    onSave,
  });
}

/** Partition écrite à la main, ou tirée d'un enregistrement (`rec`). */
function resumeNewTune({ title = NO_TITLE, abc, k: kind }) {
  const onSave = (written) => {
    const tune = parseTune(written);
    if (!tune) {
      notify("Partition invalide.");
      return;
    }
    Object.assign(tune, { title: displayTitle(title), added: Date.now(), draft: 1 });
    getTunes().push(tune);
    saveData();
    refreshNavigation();
    notify(`📝 « ${tune.title} » est enregistré en brouillon.`);
    toast("📝 Brouillon enregistré", `${tune.title} · Mes morceaux → Brouillons`);
  };
  const dk = kind === "rec" ? "rec" : "new";
  openScoreEditor(null, { title, abc, dk, resume: true, onSave });
}
