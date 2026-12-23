/** Morceaux en commun : filtres et liste, par nombre de musiciens ou par rythme. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { compareRhythms, normalizeTitle, stopPlayback } from "../../../shared/legacy.js";
import { getRhythmColor } from "../../../shared/legacy-tune.js";
import { common } from "../state.js";
import { createGroupHeader, createNote, render } from "../templates.js";
import { createComposer } from "./composer.js";
import { filterTunes, groupTunes, isSearching, UNKNOWN } from "./merge.js";
import { createSharedTune } from "./tune-card.js";

const MAX_PLAYERS_CHOICE = 10;
const EVERYONE_COLOR = "#2e9e5b";
const DEFAULT_COLOR = "var(--ac)";

export function showSharedTunes(container, context) {
  const { content, refs } = render("common-tunes");
  const drawList = () => refs.list.replaceChildren(createList({ ...context, drawList }));
  fillFilters(refs, drawList, context.reload);
  refs.compose.classList.toggle("p", common.isComposing);
  refs.compose.addEventListener("click", () => {
    common.isComposing = !common.isComposing;
    common.openKey = null;
    stopPlayback();
    context.redraw();
  });
  if (common.isComposing) refs.composer.replaceWith(createComposer(context));
  else refs.composer.remove();
  container.append(content);
  drawList();
}

function fillFilters(refs, drawList, reload) {
  const choices = listChoices();
  refs.query.value = common.filters.query;
  refs.query.addEventListener("input", () => change("query", refs.query.value));
  for (const [name, options] of Object.entries(choices)) {
    addOptions(refs[name], options);
    selectValue(refs[name], common.filters[name]);
    refs[name].addEventListener("change", () => change(name, refs[name].value));
  }

  function change(name, value) {
    common.filters[name] = value;
    common.openKey = null;
    // « Les présents » change les catalogues à réunir.
    if (name === "among") reload();
    else drawList();
  }
}

function listChoices() {
  const { tunes } = common.repertoire;
  const { presentIds } = common;
  const rhythms = [...new Set(tunes.map(({ rhythm }) => rhythm))].sort(compareRhythms);
  const tonalities = [...new Set(tunes.map(({ tonality }) => tonality).filter(Boolean))].sort();
  const among = [{ value: "members", label: "Parmi : tous les inscrits" }];
  if (presentIds) {
    const label = `Parmi : les présents à la prochaine session (${presentIds.size})`;
    among.push({ value: "present", label });
  }
  return {
    among,
    sortBy: [
      { value: "players", label: "Tri : les mieux connus d’abord" },
      { value: "title", label: "Tri : titre (A-Z)" },
    ],
    groupBy: [
      { value: "players", label: "Grouper : nombre de musiciens" },
      { value: "rhythm", label: "Grouper : rythme" },
    ],
    rhythm: [
      { value: "", label: "Tous rythmes" },
      ...rhythms.map((rhythm) => ({ value: rhythm, label: describeRhythm(rhythm) })),
    ],
    key: [
      { value: "", label: "Toutes tonalités" },
      ...tonalities.map((tonality) => ({ value: tonality, label: tonality })),
    ],
    minPlayers: listPlayerCounts(tunes),
    shared: [
      { value: "", label: "Mon catalogue : tous" },
      { value: "known", label: "🤝 Que je connais" },
      { value: "unknown", label: "✨ Que je n’ai pas" },
    ],
  };
}

const describeRhythm = (rhythm) => (rhythm === UNKNOWN ? "Rythme non précisé" : rhythm);

function listPlayerCounts(tunes) {
  const highest = Math.max(2, ...tunes.map(({ playerCount }) => playerCount));
  const choices = [];
  for (let count = 2; count <= Math.min(highest, MAX_PLAYERS_CHOICE); count += 1) {
    choices.push({ value: String(count), label: `Joué par au moins ${count} musiciens` });
  }
  return [...choices, { value: "1", label: "Tous, même joués par 1 seul" }];
}

function createList(context) {
  const { repertoire, filters } = common;
  if (!repertoire.tunes.length) {
    const reason = "les inscrits n’ont pas encore de catalogue visible.";
    return createNote(`Le répertoire est vide : ${reason}`);
  }
  const query = normalizeTitle(filters.query);
  const shown = filterTunes(repertoire.tunes, { ...filters, query }, context.isKnown);
  if (!shown.length) return createNote("Aucun morceau ne correspond.");
  const content = document.createDocumentFragment();
  groupTunes(shown, filters, compareRhythms).forEach((group, index) => {
    content.append(...createGroup(group, index === 0, context));
  });
  return content;
}

/** Le premier groupe de musiciens est ouvert ; les autres s'ouvrent au toucher. */
function createGroup({ value, tunes }, isFirst, context) {
  const { filters, toggledGroups } = common;
  const isByPlayers = filters.groupBy === "players";
  const id = `${filters.groupBy}|${value}`;
  const isOpenAtFirst = isByPlayers && isFirst;
  const isOpen = isSearching(filters) || toggledGroups.has(id) !== isOpenAtFirst;
  const header = createGroupHeader({
    ...(isByPlayers ? describePlayers(value, context.session) : describeRhythmGroup(value)),
    count: tunes.length,
    isOpen,
    onToggle: () => {
      if (!toggledGroups.delete(id)) toggledGroups.add(id);
      context.drawList();
    },
  });
  return isOpen ? [header, ...tunes.map((tune) => createSharedTune(tune, context))] : [header];
}

const describeRhythmGroup = (rhythm) => ({
  label: describeRhythm(rhythm),
  color: getRhythmColor(rhythm),
});

function describePlayers(count, { memberCount }) {
  if (count >= memberCount && memberCount > 1) {
    return { label: `🎉 Tout le monde (${count}/${memberCount})`, color: EVERYONE_COLOR };
  }
  const plural = count > 1 ? "s" : "";
  return { label: `👥 ${count} musicien${plural} sur ${memberCount}`, color: DEFAULT_COLOR };
}
