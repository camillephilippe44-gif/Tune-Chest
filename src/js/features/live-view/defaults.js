/** Mon réglage de départ : ce que je vois, dans tout le Live, des chansons et des suites. */
import { confirmAction, translate } from "../../bridges/live-view.js";
import { isShownByDefault, SETS, showByDefault, SONGS } from "../../services/my-live.js";
import { countOwnChoices, forgetOwnChoices } from "../../services/own-live-choices.js";
import { createHeadKinds } from "./heads.js";
import { getPartName, listNamedParts } from "./parts.js";
import { render } from "./templates.js";

const APPLY_QUESTION =
  "Appliquer ce réglage à tous les titres ? Les suites et chansons réglées à part, dans toutes tes" +
  " setlists, le suivront aussi sur cet appareil.";
const KINDS = { [SONGS]: "🎤 Chansons", [SETS]: "🎶 Suites" };

export function createDefaults() {
  const { content, refs } = render("live-defaults");
  refs.kinds.append(...createDefaultKinds(showHint));
  showHint();
  return content;

  /** Ce qui est coché pour les chansons : là où les musiciens choisissent le plus différemment. */
  function showHint() {
    const shown = listNamedParts(SONGS).filter((part) => isShownByDefault(SONGS, part));
    refs.hint.textContent = shown.map((part) => translate(getPartName(SONGS, part))).join(", ");
  }
}

/** Les cases : autour du nom, puis pour les chansons et pour les suites ; et « Appliquer à tous ». */
export function createDefaultKinds(onChange = () => {}) {
  return [...createHeadKinds(onChange), ...Object.keys(KINDS).map(createKind), createApply()];

  function createKind(kind) {
    const { group, title, parts } = render("live-defaults-kind").refs;
    title.textContent = KINDS[kind];
    group.ariaLabel = translate(KINDS[kind]);
    parts.append(...listNamedParts(kind).map((part) => createPart(kind, part)));
    return group;
  }

  function createPart(kind, part) {
    const { content: label, refs: row } = render("live-default");
    row.name.textContent = getPartName(kind, part);
    row.box.checked = isShownByDefault(kind, part);
    row.box.addEventListener("change", () => {
      showByDefault(kind, part, row.box.checked);
      onChange();
    });
    return label;
  }
}

/** Les titres réglés à part ne suivent pas ces cases : de quoi les y ramener d'un coup. */
function createApply() {
  const { apply, note, button } = render("live-defaults-apply").refs;
  button.addEventListener("click", async () => {
    if (!(await confirmAction(APPLY_QUESTION))) return;
    forgetOwnChoices();
    draw();
  });
  draw();
  return apply;

  function draw() {
    const count = countOwnChoices();
    button.hidden = !count;
    note.textContent = count
      ? `Titres réglés à part : ${count}`
      : "✓ Tous les titres suivent ce réglage.";
  }
}
