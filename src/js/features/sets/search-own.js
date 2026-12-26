/** Recherche dans Mes morceaux, pour l'éditeur de suites. */
import { getSets, getTunes, saveData, toast } from "../../bridges/common.js";
import { drawClickableScore } from "../../bridges/sets.js";
import { hasStyle, makeFavoriteVersion, matchesQuery } from "../../bridges/tune.js";
import { addTune, findEditedIndex, getDraft, hasTune } from "./draft.js";
import { createFoundTune, createResultsTitle } from "./found-tune.js";
import { muteChords } from "./playback.js";
import { createMessage } from "./templates.js";

const MAX_RESULTS = 12;
/** Version et aperçu choisis pour chaque morceau trouvé. */
const states = new Map();

/** `onAdd` : appelé après un ajout, pour redessiner la suite et les résultats. */
export function drawOwnResults(container, onAdd) {
  const { text, rhythm, key, region, isAutomatic } = getDraft().search;
  if (!text.trim() && (isAutomatic || !(rhythm || key || region))) {
    container.replaceChildren();
    return;
  }
  const found = findTunes();
  const shown = found.slice(0, MAX_RESULTS).map((tune) =>
    createResult(tune, {
      onAdd,
      onChange: () => drawOwnResults(container, onAdd),
    }),
  );
  container.replaceChildren(...shown.map(({ card }) => card));
  if (found.length) {
    container.prepend(createResultsTitle({ label: "🎵 Dans mes morceaux", count: found.length }));
  } else {
    container.append(createMessage("Aucun morceau dans tes morceaux."));
  }
  const hiddenCount = found.length - MAX_RESULTS;
  if (hiddenCount > 0) {
    container.append(createMessage(`… ${hiddenCount} autres : précise la recherche.`));
  }
  for (const { drawScore } of shown) drawScore();
}

function findTunes() {
  const { text, rhythm, key, region } = getDraft().search;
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
    .sort((a, b) => (b.stars || 0) - (a.stars || 0) || a.title.localeCompare(b.title));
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
