/** Morceau trouvé par la recherche de l'éditeur : l'écouter, voir sa partition, l'ajouter. */
import { addOptions, setCssVariables, setTextOrRemove } from "../../shared/dom.js";
import { displayTitle, playTunes, stopPlayback } from "../../bridges/common.js";
import { createTuneDiscsButton } from "../../bridges/discography.js";
import { getRhythmColor, togglePlayback } from "../../bridges/tune.js";
import { render } from "./templates.js";

/** Titre d'une liste repliée : le toucher l'ouvre ou la referme. */
export function createFoldTitle({ label, count, isOpen, onToggle }) {
  const { button, ...refs } = render("results-fold").refs;
  refs.label.textContent = label;
  refs.count.textContent = count;
  refs.arrow.textContent = isOpen ? "▴" : "▾";
  button.ariaExpanded = String(isOpen);
  button.addEventListener("click", onToggle);
  return button;
}

export function createResultsTitle({ label, count, hint }) {
  const { header, ...refs } = render("results-title").refs;
  refs.label.textContent = label;
  setTextOrRemove(refs.count, count === undefined ? "" : String(count));
  setTextOrRemove(refs.hint, hint);
  return header;
}

/**
 * `versions` : `[{ label, key }]` ; `state` : `{ version, isPreviewOpen }`, modifié ici.
 * `getAbc` rend la partition à jouer ; `onChange` redessine les résultats.
 * Rend `{ card, score }` ; `score` est absent si la partition est repliée.
 */
export function createFoundTune({ tune, versions, state, sets = [], getAbc, onAdd, onChange }) {
  const { card, ...refs } = render("found-tune").refs;
  setCssVariables(card, { "--rc": getRhythmColor(tune.rhythm) });
  refs.title.textContent = displayTitle(tune.title);
  refs.meta.textContent = describe(tune, versions[state.version].key);
  setTextOrRemove(refs.alias, tune.alias && `aussi appelé « ${tune.alias} »`);
  fillSetBadge(refs, sets);
  fillVersions(refs, versions, state, onChange);

  refs.play.addEventListener("click", () =>
    togglePlayback(refs.play, "■", () => playTunes([getAbc()])),
  );
  refs.preview.textContent = state.isPreviewOpen ? "▴" : "👁";
  refs.preview.addEventListener("click", () => {
    stopPlayback();
    state.isPreviewOpen = !state.isPreviewOpen;
    onChange();
  });
  refs.add.addEventListener("click", () => {
    stopPlayback();
    onAdd();
  });
  if (state.isPreviewOpen) card.append(createTuneDiscsButton(tune));
  else refs.score.remove();
  return { card, score: state.isPreviewOpen ? refs.score : null };
}

const describe = ({ rhythm, key, bars, sty }, versionKey) =>
  [rhythm || "?", versionKey || key || "?", bars && `${bars} mes.`, sty]
    .filter(Boolean)
    .join(" · ");

function fillSetBadge({ sets: badge, setCount }, sets) {
  if (!sets.length) {
    badge.remove();
    return;
  }
  const names = sets.map(({ num, name }) => (num ? `n° ${num} ${name}` : name)).join(", ");
  badge.title = `Déjà dans ${sets.length > 1 ? `${sets.length} suites` : "une suite"} : ${names}`;
  setTextOrRemove(setCount, sets.length > 1 ? String(sets.length) : "");
}

function fillVersions({ versionRow, version }, versions, state, onChange) {
  if (versions.length < 2) {
    versionRow.remove();
    return;
  }
  addOptions(
    version,
    versions.map(({ label, key }, value) => ({ value, label: key ? `${label} · ${key}` : label })),
  );
  version.value = state.version;
  version.addEventListener("change", () => {
    state.version = Number(version.value);
    stopPlayback();
    onChange();
  });
}
