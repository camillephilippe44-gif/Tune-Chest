/** Mon réglage de départ : ce que je vois, dans tout le Live, des chansons et des suites. */
import { saveData, translate } from "../../bridges/live-view.js";
import { isShownByDefault, SETS, showByDefault, SONGS } from "../../services/my-live.js";
import { createHeadKinds } from "./heads.js";
import { getPartName, listNamedParts } from "./parts.js";
import { render } from "./templates.js";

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

/** Les cases seules : autour du nom, puis pour les chansons et pour les suites. */
export function createDefaultKinds(onChange = () => {}) {
  return [...createHeadKinds(onChange), ...Object.keys(KINDS).map(createKind)];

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
      saveData();
      onChange();
    });
    return label;
  }
}
