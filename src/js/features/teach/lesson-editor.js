/** Fenêtre d'un cours : date, texte, morceaux, liens, devoirs. */
import { openDialog } from "../../shared/dom.js";
import { confirmAction, getTunes, normalizeTitle, notify } from "../../bridges/common.js";
import { createId } from "../../bridges/sharing.js";
import {
  formatHomework,
  formatLinks,
  getToday,
  listPaths,
  parseHomework,
  parseLinks,
  updateFields,
} from "./lessons.js";
import { findLessonTune, saveSheet, view } from "./store.js";
import { render } from "./templates.js";

const MAX_SUGGESTIONS = 8;

/** Modifie `lesson`, ou crée un nouveau cours si `lesson` est vide. */
export function openLessonEditor(sheet, lesson, refresh) {
  const isNew = !lesson;
  const edited = lesson || { id: createId(), d: getToday(), pc: view.path };
  const { refs } = render("lesson-editor");
  const close = openDialog(refs.dialog);

  refs.title.textContent = `${isNew ? "Nouveau cours" : "Cours"} · ${sheet.name}`;
  fillFields(refs, edited);
  refs.paths.append(...listPaths(sheet.les).map((path) => new Option(path, path)));
  const tunePicker = mountTunePicker(refs, sheet, edited.tun);

  refs.cancel.addEventListener("click", close);
  refs.save.addEventListener("click", () => {
    if (!refs.day.value) {
      notify("Choisis la date.");
      return;
    }
    updateFields(edited, { ...readFields(refs, edited), tun: tunePicker.getTuneIds() });
    if (isNew) sheet.les.push(edited);
    saveSheet(sheet);
    close();
    refresh();
  });

  if (isNew) refs.remove.remove();
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Supprimer ce cours ?"))) return;
    sheet.les = sheet.les.filter((other) => other !== edited);
    saveSheet(sheet);
    close();
    refresh();
  });
}

function fillFields(refs, lesson) {
  refs.day.value = lesson.d;
  refs.time.value = lesson.h || "";
  refs.name.value = lesson.ti || "";
  refs.path.value = lesson.pc || "";
  refs.text.value = lesson.tx || "";
  refs.links.value = formatLinks(lesson.lk);
  refs.homework.value = formatHomework(lesson.hw);
  // Une partie déjà remplie s'ouvre d'elle-même.
  refs.tunesPart.open = Boolean(lesson.tun?.length);
  refs.linksPart.open = Boolean(lesson.lk?.length);
  refs.pathPart.open = Boolean(lesson.pc);
}

const readFields = (refs, lesson) => ({
  d: refs.day.value,
  h: refs.time.value,
  ti: refs.name.value.trim(),
  pc: refs.path.value.trim(),
  tx: refs.text.value.trim(),
  lk: parseLinks(refs.links.value),
  hw: parseHomework(refs.homework.value, lesson.hw, createId),
});

/** Morceaux du cours : ceux choisis, et une recherche dans le catalogue pour en ajouter. */
function mountTunePicker({ chosen, search, suggestions }, sheet, initialIds = []) {
  let tuneIds = initialIds.map(String);

  function draw() {
    const buttons = tuneIds
      .map((id) => ({ id, tune: findLessonTune(sheet, id) }))
      .filter(({ tune }) => tune)
      .map(({ id, tune }) => createChosen(tune, () => setTunes(tuneIds.filter((x) => x !== id))));
    chosen.replaceChildren(...buttons);
    suggestions.replaceChildren(...findSuggestions().map(createSuggestion));
  }

  function setTunes(newIds) {
    tuneIds = newIds;
    draw();
  }

  function findSuggestions() {
    const words = normalizeTitle(search.value);
    if (!words) return [];
    const matches = (tune) =>
      normalizeTitle(tune.title).includes(words) && !tuneIds.includes(String(tune.id));
    return getTunes().filter(matches).slice(0, MAX_SUGGESTIONS);
  }

  function createSuggestion(tune) {
    const { content, refs } = render("tune-suggestion");
    refs.title.textContent = `＋ ${tune.title}`;
    refs.details.textContent = [tune.rhythm, tune.key].filter(Boolean).join(" ");
    refs.button.addEventListener("click", () => {
      search.value = "";
      setTunes([...tuneIds, String(tune.id)]);
    });
    return content;
  }

  search.addEventListener("input", draw);
  draw();
  return { getTuneIds: () => tuneIds };
}

function createChosen(tune, onRemove) {
  const { content, refs } = render("chosen-tune");
  refs.button.textContent = `🎼 ${tune.title} ✕`;
  refs.button.addEventListener("click", onRemove);
  return content;
}
