/** Versions d'un morceau : choisir celle qui s'affiche, en importer d'autres. */
import { confirmAction, saveData, stopPlayback, toast } from "../../shared/legacy.js";
import {
  answerVersionUpdate,
  createVersionUpdates,
  getShownVersion,
  makeFavoriteVersion,
  openFriendGrids,
  openFriendVersions,
  openSessionVersions,
  setShownVersion,
} from "../../shared/legacy-tune.js";
import { redrawList } from "./redraw.js";
import { render } from "./templates.js";

const DEFAULT_NAME = "Ma version";
const UPDATE_ACTION = /^vup(v|p|ok|no)$/;

/** Boutons au-dessus de la partition. La version 0 est la préférée ; les autres sont dans `alts`. */
export function createVersionButtons(tune) {
  const versions = tune.alts ?? [];
  if (!versions.length) return "";
  const { content, refs } = render("version-buttons");
  const id = String(tune.id);
  const shown = getShownVersion(id);
  const names = [
    `★ ${tune.vlbl || DEFAULT_NAME}`,
    ...versions.map(({ lbl }, index) => lbl || `Version ${index + 2}`),
  ];
  refs.choices.append(...names.map((name, index) => createChoice(id, name, index, shown)));

  if (!shown) {
    refs.other.remove();
    return content;
  }
  refs.hint.remove();
  refs.key.textContent = versions[shown - 1]?.key || "";
  refs.prefer.addEventListener("click", () => {
    stopPlayback();
    makeFavoriteVersion(tune, shown);
    toast("★ Version préférée changée", tune.title);
    redrawList();
  });
  refs.remove.addEventListener("click", () => removeVersion(tune, shown));
  return content;
}

function createChoice(id, name, index, shown) {
  const button = document.createElement("button");
  button.textContent = name;
  button.classList.toggle("p", index === shown);
  button.addEventListener("click", () => {
    stopPlayback();
    setShownVersion(id, index);
    redrawList();
  });
  return button;
}

async function removeVersion(tune, shown) {
  const version = tune.alts?.[shown - 1];
  if (!version) return;
  if (!(await confirmAction(`Supprimer « ${version.lbl || "cette version"} » ?`))) return;
  stopPlayback();
  tune.alts.splice(shown - 1, 1);
  if (!tune.alts.length) delete tune.alts;
  setShownVersion(String(tune.id), 0);
  saveData();
  redrawList();
}

export function createVersionsSection(tune) {
  const { content, refs } = render("versions");
  const id = String(tune.id);
  if (tune.from) refs.from.textContent = String(tune.from).split(" (")[0];
  else refs.origin.remove();
  refs.hint.before(createVersionUpdates(tune));
  refs.hint.textContent = describeVersions(tune.alts?.length);
  refs.hint.after(createVersionButtons(tune));
  refs.section.addEventListener("click", ({ target }) => {
    const action = target.dataset.a;
    if (UPDATE_ACTION.test(action)) answerVersionUpdate(action, id, target);
  });
  refs.friendVersions.addEventListener("click", () => openFriendVersions(id));
  refs.sessionVersions.addEventListener("click", () => openSessionVersions(id));
  refs.friendGrids.addEventListener("click", () => openFriendGrids(id));
  return content;
}

function describeVersions(count) {
  if (!count) {
    return (
      "Tu as une seule version de ce morceau. Tu peux en importer d’autres ci-dessous :" +
      " elles s’ajoutent à côté de la tienne, sans la remplacer."
    );
  }
  return (
    `Tu as ${count + 1} versions de ce morceau. Choisis celle qui s’affiche avec les boutons` +
    " « Versions » au-dessus de la partition, ou fais-en ta version préférée (★)."
  );
}
