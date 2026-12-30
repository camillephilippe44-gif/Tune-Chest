/** Recherche dans Mes morceaux, pour l'éditeur de suites. */
import {
  findTune,
  getSets,
  getTunes,
  saveData,
  stopPlayback,
  toast,
} from "../../bridges/common.js";
import { drawClickableScore } from "../../bridges/sets.js";
import { hasStyle, makeFavoriteVersion, matchesQuery } from "../../bridges/tune.js";
import { addTune, findEditedIndex, getDraft, hasTune } from "./draft.js";
import { createFoldTitle, createFoundTune, createResultsTitle } from "./found-tune.js";
import { muteChords } from "./playback.js";
import { createMessage, render } from "./templates.js";

/** Morceaux montrés d'abord, puis à chaque « Afficher plus ». */
const PAGE_SIZE = 6;
/** Version et aperçu choisis pour chaque morceau trouvé. */
const states = new Map();

/**
 * Mes morceaux sont repliés sous leur titre, pour garder « Enregistrer » à portée ; ouverts, ils le
 * restent, pour en ajouter plusieurs. Une recherche les montre. `onAdd` : appelé après un ajout, pour
 * redessiner la suite et les résultats.
 */
export function drawOwnResults(container, onAdd, count = PAGE_SIZE) {
  const found = findTunes();
  const draft = getDraft();
  const isOpen = isSearching() || draft.isListOpen;
  if (found.length && !isOpen) {
    container.replaceChildren(createTitle());
    return;
  }
  const shown = found.slice(0, count).map((tune) =>
    createResult(tune, {
      onAdd,
      onChange: () => drawOwnResults(container, onAdd, count),
    }),
  );
  container.replaceChildren(...shown.map(({ card }) => card));
  if (found.length) container.prepend(createTitle());
  else container.append(createMessage(describeNothing()));
  if (found.length > count) {
    const { more } = render("more-tunes").refs;
    more.addEventListener("click", () => drawOwnResults(container, onAdd, count + 2 * PAGE_SIZE));
    container.append(more);
  }
  for (const { drawScore } of shown) drawScore();

  function createTitle() {
    const title = { label: "🎵 Dans mes morceaux", count: found.length };
    if (isSearching()) return createResultsTitle(title);
    const onToggle = () => {
      stopPlayback();
      draft.isListOpen = !draft.isListOpen;
      drawOwnResults(container, onAdd);
    };
    return createFoldTitle({ ...title, isOpen, onToggle });
  }
}

function isSearching() {
  const { text, rhythm, key, region } = getDraft().search;
  return Boolean(text.trim() || rhythm || key || region);
}

function describeNothing() {
  if (isSearching()) return "Aucun morceau dans tes morceaux.";
  return getDraft().ids.length
    ? "Tous tes morceaux sont déjà dans la suite."
    : "Pas encore de morceau : cherche un titre pour en trouver dans The Session.";
}

/** D'abord ceux du même rythme que le premier morceau de la suite. */
function findTunes() {
  const { ids, search } = getDraft();
  const { text, rhythm, key, region } = search;
  const firstRhythm = findTune(ids[0])?.rhythm;
  const isSameRhythm = (tune) => Number(tune.rhythm === firstRhythm);
  return getTunes()
    .filter(
      (tune) =>
        tune.abc &&
        !tune.learn &&
        (!rhythm || tune.rhythm === rhythm) &&
        (!key || tune.key === key) &&
        (!region || hasStyle(tune, region)) &&
        (!text.trim() || matchesQuery(tune.title, text)) &&
        !hasTune(tune.id),
    )
    .sort(
      (a, b) =>
        isSameRhythm(b) - isSameRhythm(a) ||
        (b.stars || 0) - (a.stars || 0) ||
        a.title.localeCompare(b.title),
    );
}

const listVersions = ({ abc, key, vlbl, alts = [] }) => [
  { abc, key, label: `★ ${vlbl || "Version préférée"}` },
  ...alts.map((version, index) => ({
    abc: version.abc,
    key: version.key,
    label: version.lbl || `Version ${index + 2}`,
  })),
];

function createResult(tune, { onAdd, onChange }) {
  const id = String(tune.id);
  if (!states.has(id)) states.set(id, { version: 0, isPreviewOpen: false });
  const state = states.get(id);
  const versions = listVersions(tune);
  const { abc } = versions[state.version] || versions[0];
  const { card, score } = createFoundTune({
    tune,
    versions,
    state,
    sets: listSetsWith(id),
    getAbc: () => muteChords(tune, abc),
    onAdd: () => {
      chooseVersion(tune, state.version);
      states.delete(id);
      addTune(id);
      onAdd();
    },
    onChange: () => {
      closeOtherPreviews(id);
      onChange();
    },
  });
  const drawScore = () => {
    if (score) drawClickableScore(score, abc, { playedAbc: muteChords(tune, abc) });
  };
  return { card, drawScore };
}

function closeOtherPreviews(id) {
  for (const [otherId, state] of states) if (otherId !== id) state.isPreviewOpen = false;
}

function listSetsWith(id) {
  const editedIndex = findEditedIndex();
  return getSets().filter(
    ({ ids }, index) => index !== editedIndex && ids.some((other) => String(other) === id),
  );
}

/** Une suite joue toujours la version préférée : celle qu'on ajoute le devient. */
function chooseVersion(tune, version) {
  if (!version) return;
  makeFavoriteVersion(tune, version);
  saveData();
  toast("★ Version préférée changée", `${tune.title} : c’est elle qui sera jouée dans tes suites`);
}
