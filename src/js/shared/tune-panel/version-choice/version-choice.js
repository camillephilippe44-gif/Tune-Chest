/** Fenêtre « 🔀 Changer la version » d'un morceau : on cherche partout, puis on trie. */
import { describeError, stopPlayback } from "../../../bridges/common.js";
import { loadTemplates, openDialog } from "../../dom.js";
import { normalizeAbc } from "../../music/abc-text.js";
import { createSearches } from "./load-versions.js";
import { createVersionCard } from "./version-card.js";
import html from "./version-choice.html";
import { ALL, filterVersions, FRIENDS, groupVersions, MINE, SESSION } from "./versions-found.js";

const render = loadTemplates(html);
const SOURCES = [
  { source: ALL, label: "Tout" },
  { source: SESSION, label: "The Session" },
  { source: MINE, label: "Mes morceaux" },
  { source: FRIENDS, label: "Amis" },
];
/** Un message plus court vient du navigateur et n'explique rien. */
const MIN_EXPLANATION_LENGTH = 20;

/**
 * `onChoose` reçoit la version choisie, `{ abc, key… }`, et ses origines, `[{ source, name }]`.
 * Sans options, les textes sont ceux d'un groupe ; `accepts(version)` écarte d'autres airs.
 */
export function openVersionChoice(tune, onChoose, { hint, current, accepts = () => true } = {}) {
  stopPlayback();
  const { dialog, title, close: closeButton, ...refs } = render("version-choice").refs;
  const close = openDialog(dialog, stopPlayback);
  const currentNotes = normalizeAbc(tune.abc);
  const cards = new Map();
  const found = [];
  let shownSource = ALL;
  let pendingCount = 0;
  title.textContent = `🔀 ${tune.title}`;
  if (hint) refs.hint.textContent = hint;
  closeButton.addEventListener("click", close);

  for (const { load } of createSearches(tune)) search(load);
  draw();

  async function search(load) {
    pendingCount += 1;
    try {
      found.push(...(await load()).filter(({ tune: version }) => accepts(version)));
    } catch (error) {
      showProblem(error);
    }
    pendingCount -= 1;
    if (dialog.isConnected) draw();
  }

  function draw() {
    const versions = groupVersions(found);
    const shown = filterVersions(versions, shownSource);
    refs.sources.replaceChildren(...SOURCES.map((source) => createSourceButton(source, versions)));
    refs.status.textContent = describe(shown.length, pendingCount);
    // Les cartes déjà là restent les mêmes : une lecture ou une partition ouverte continue.
    refs.versions.replaceChildren(...shown.map(getCard));
  }

  function getCard(version) {
    const { notes, origins } = version;
    if (!cards.has(notes)) {
      const isCurrent = notes === currentNotes;
      const options = { isCurrent, currentLabel: current, onChoose: choose };
      cards.set(notes, createVersionCard(render, version, options));
    }
    const { card, update } = cards.get(notes);
    update(origins);
    return card;

    function choose() {
      close();
      onChoose(version.tune, version.origins);
    }
  }

  function createSourceButton({ source, label }, versions) {
    const { source: button } = render("version-source").refs;
    button.textContent = `${label} (${filterVersions(versions, source).length})`;
    button.classList.toggle("p", source === shownSource);
    button.ariaPressed = String(source === shownSource);
    button.addEventListener("click", () => {
      shownSource = source;
      draw();
    });
    return button;
  }

  function showProblem(error) {
    const { text } = render("version-problem").refs;
    const isExplained = error.message?.length > MIN_EXPLANATION_LENGTH;
    text.textContent = isExplained ? error.message : describeError(error);
    refs.problems.append(text);
  }
}

function describe(count, pendingCount) {
  if (pendingCount) return "Recherche des versions…";
  if (!count) return "Aucune version trouvée ici.";
  return count > 1 ? `${count} versions trouvées` : "1 version trouvée";
}
