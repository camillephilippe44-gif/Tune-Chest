/** Formulaire d'une suite : répertoires, morceaux, recherche, nom et numéro. */
import { addOptions, selectValue } from "../../shared/dom.js";
import {
  compareRhythms,
  getActiveTab,
  getTunes,
  listRhythms,
  notify,
  toast,
} from "../../bridges/common.js";
import { hasStyle, listStyles } from "../../bridges/tune.js";
import { USUAL_KEYS } from "../../shared/music/keys.js";
import { joinTitles } from "./category.js";
import { fillDraftTunes } from "./draft-tunes.js";
import { getDraft, isEditingSet, resetDraft, saveDraft } from "./draft.js";
import { drawDiscResults } from "./search-discs.js";
import { drawOwnResults } from "./search-own.js";
import { drawSessionResults } from "./search-session.js";
import { render } from "./templates.js";
import { describePublished } from "./visibility.js";
import { createRepertoireButtons } from "../../shared/repertoires.js";

export function createEditor({ onClose, isInline = false }) {
  const { content, refs } = render("editor");
  const isEditing = isEditingSet();
  refs.editor.classList.toggle("is-inline", isInline);
  // Grand écran : dans la colonne de droite (css/page.css).
  refs.editor.classList.toggle("op", isInline);
  refs.title.textContent = isEditing ? "✏️ Modifier la suite" : "📑 Nouvelle suite";
  fillFields(refs);
  fillChosenContexts(refs.contexts);
  fillSearch(refs);

  const cancel = () => {
    resetDraft();
    onClose();
  };
  if (isEditing) refs.cancel.addEventListener("click", cancel);
  else refs.cancel.remove();
  if (isEditing || getActiveTab() === "newset") refs.close.remove();
  else refs.close.addEventListener("click", cancel);
  refs.save.addEventListener("click", () => save(onClose));
  return content;
}

function save(onClose) {
  if (!getDraft().ids.length) {
    notify("Ajoute au moins un morceau.");
    return;
  }
  const published = describePublished(saveDraft());
  notify("Suite enregistrée.");
  if (published) {
    toast("🌍 Suite visible", published);
  } else if (getActiveTab() === "newset") {
    toast("📑 Suite enregistrée", "Retrouve-la dans l’onglet Suites");
  }
  onClose();
}

function fillFields({ name, number, isVisible }) {
  const draft = getDraft();
  name.value = draft.name;
  name.addEventListener("input", () => {
    draft.name = name.value;
  });
  number.value = draft.num || "";
  number.addEventListener("input", () => {
    draft.num = Number(number.value) || 0;
  });
  isVisible.checked = !draft.isPrivate;
  isVisible.addEventListener("change", () => {
    draft.isPrivate = !isVisible.checked;
  });
}

function fillChosenContexts(container) {
  const buttons = createRepertoireButtons(getDraft().ctx, (chosen) => {
    getDraft().ctx = chosen;
    fillChosenContexts(container);
  });
  container.replaceChildren(...buttons);
}

function fillSearch(refs) {
  const { search } = getDraft();
  const drawResults = () => {
    drawOwnResults(refs.ownResults, redraw);
    drawSessionResults(refs.sessionResults, redraw);
    drawDiscResults(refs.discResults);
  };
  /** Après un ajout ou un retrait : la recherche et les listes suivent la suite. */
  const { placeholder } = refs.name;
  const redraw = () => {
    refs.name.placeholder = joinTitles(getDraft().ids) || placeholder;
    refs.search.value = search.text;
    refs.rhythm.value = search.rhythm;
    fillDraftTunes(refs.tunes, redraw);
    drawResults();
  };

  fillSearchChoices(refs);
  refs.search.addEventListener("input", () => {
    search.text = refs.search.value;
    drawResults();
  });
  for (const name of ["rhythm", "key", "region"]) {
    refs[name].addEventListener("change", () => {
      search[name] = refs[name].value;
      drawResults();
    });
  }
  redraw();
}

function fillSearchChoices({ rhythm, key, region, regionRow }) {
  const { search } = getDraft();
  const tunes = getTunes().filter(({ abc }) => abc);
  // Pas seulement ceux de mes morceaux : la recherche va aussi dans The Session.
  const listValues = (name, usual) =>
    [...new Set([...usual, ...tunes.map((tune) => tune[name])])].filter(
      (value) => value && value !== "?",
    );
  const toOption = (value) => ({ value, label: value });
  addOptions(rhythm, listValues("rhythm", listRhythms()).sort(compareRhythms).map(toOption));
  addOptions(key, listValues("key", USUAL_KEYS).sort().map(toOption));
  selectValue(rhythm, search.rhythm);
  selectValue(key, search.key);

  const styles = listStyles().filter((name) => tunes.some((tune) => hasStyle(tune, name)));
  if (!styles.length) regionRow.remove();
  addOptions(
    region,
    styles.map((name) => ({ value: name, label: `🗺 ${name}` })),
  );
  selectValue(region, search.region);
}
