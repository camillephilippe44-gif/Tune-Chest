/** Répertoire d'une session, choisi par ses administrateurs. */
import { setCssVariables, setTextOrRemove } from "../../../shared/dom.js";
import { formatTimeAgo } from "../../../shared/dates.js";
import {
  compareRhythms,
  describeError,
  displayTitle,
  normalizeTitle,
  notify,
  openTab,
  showScreen,
  stopPlayback,
} from "../../../shared/legacy.js";
import { importTunes } from "../../../shared/legacy-sessions.js";
import { getRhythmColor } from "../../../shared/legacy-tune.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { createOpenTune, createOwnedTag, createOwnTuneFinder } from "../owned-tunes.js";
import { agenda, official } from "../state.js";
import { fetchRepertoire, saveRepertoire } from "../store.js";
import {
  createGroupHeader,
  createHeading,
  createNote,
  createTitleBar,
  render,
} from "../templates.js";
import { groupByRhythm, removeTune } from "./contents.js";
import { pickSet, pickTunes } from "./pickers.js";

/** Jusqu'à ce nombre de morceaux, tous les rythmes sont ouverts. */
const SHORT_LIST = 25;

export async function showRepertoire() {
  const { session } = official;
  const { content, body } = createTitleBar({
    backLabel: "← Session",
    symbol: "⭐",
    title: session.name,
    loadingText: "Chargement…",
    onBack: () => {
      stopPlayback();
      agenda.session = session;
      openTab("agd");
    },
  });
  showScreen(content);
  await loadAndDraw(body, session);
}

async function loadAndDraw(body, session) {
  let repertoire;
  try {
    repertoire = await fetchRepertoire(session.id);
  } catch (error) {
    body.replaceChildren(createNote(describeError(error)));
    return;
  }
  if (!body.isConnected) return;
  const context = {
    session,
    repertoire,
    owner: `la session « ${session.name} »`,
    findOwnTune: createOwnTuneFinder(),
    draw: () => body.replaceChildren(createContent(context)),
    save: async () => {
      try {
        await saveRepertoire(session.id, repertoire);
      } catch (error) {
        notify(describeError(error));
      }
      // Même après un échec : l'écran montre ce qui est vraiment enregistré.
      loadAndDraw(body, session);
    },
  };
  context.draw();
}

function createContent(context) {
  const { session, repertoire, findOwnTune, owner, save } = context;
  const { tunes, sets } = repertoire;
  const { content, refs } = render("repertoire");
  const missing = tunes.filter(({ title }) => !findOwnTune(title));
  fillHeader(refs, repertoire, missing.length);
  if (!session.isAdmin) refs.adminButtons.remove();
  refs.addTunes.addEventListener("click", () => pickTunes(repertoire, save));
  refs.addSet.addEventListener("click", () => pickSet(repertoire, save));
  if (!tunes.length) refs.importRow.remove();
  refs.importMissing.addEventListener("click", () => {
    if (missing.length) importTunes(missing, [], owner);
    else notify("Tu as déjà tous les morceaux du répertoire.");
  });
  if (sets.length) {
    content.append(createHeading("📑 Suites"), ...sets.map((set) => createSet(set, context)));
  }
  if (tunes.length) content.append(createHeading("🎶 Morceaux"), ...createGroups(context));
  else content.append(createEmptyCard(session));
  return content;
}

function fillHeader(refs, { tunes, sets, updatedBy, updatedAt }, missingCount) {
  if (updatedBy) {
    refs.updatedBy.textContent = updatedBy;
    refs.updatedAt.textContent = formatTimeAgo(updatedAt);
  } else {
    refs.update.remove();
  }
  refs.tuneCount.textContent = `${tunes.length} morceaux`;
  refs.setCount.textContent = `${sets.length} suites`;
  refs.missingCount.textContent = `✨ ${missingCount} que tu n’as pas`;
}

function createEmptyCard({ isAdmin }) {
  const { content, refs } = render("repertoire-empty");
  if (isAdmin) refs.member.remove();
  else refs.admin.remove();
  return content;
}

function createSet(set, { session, repertoire, findOwnTune, owner, save }) {
  const { card, ...refs } = render("repertoire-set").refs;
  const tunes = set.ids.map((id) => repertoire.tunes.find((tune) => tune.id === id));
  refs.name.textContent = set.name;
  refs.tunes.textContent = tunes
    .map((tune) => {
      if (!tune) return "?";
      return `${displayTitle(tune.title)}${findOwnTune(tune.title) ? " ✓" : ""}`;
    })
    .join(" → ");
  if (!session.isAdmin) refs.remove.remove();
  refs.remove.addEventListener("click", () => {
    repertoire.sets = repertoire.sets.filter((other) => other !== set);
    save();
  });
  refs.import.addEventListener("click", () => importTunes(tunes.filter(Boolean), [set], owner));
  return card;
}

function createGroups(context) {
  const { tunes } = context.repertoire;
  const { openGroups } = official;
  const groups = groupByRhythm(tunes, { compareRhythms, normalizeTitle });
  return groups.flatMap(({ rhythm, tunes: own }) => {
    const isOpen = openGroups.has(rhythm) || tunes.length <= SHORT_LIST;
    const header = createGroupHeader({
      label: rhythm === "?" ? "Rythme non précisé" : rhythm,
      count: own.length,
      isOpen,
      color: getRhythmColor(rhythm),
      onToggle: () => {
        if (!openGroups.delete(rhythm)) openGroups.add(rhythm);
        context.draw();
      },
    });
    return isOpen ? [header, ...own.map((tune) => createTune(tune, context))] : [header];
  });
}

function createTune(tune, { session, repertoire, findOwnTune, owner, draw, save }) {
  const { card, ...refs } = render("repertoire-tune").refs;
  const ownTune = findOwnTune(tune.title);
  setCssVariables(card, { "--rc": getRhythmColor(tune.rhythm) });
  refs.title.textContent = displayTitle(tune.title);
  setTextOrRemove(refs.tonality, getKeyLabel(tune));
  if (!session.isAdmin) refs.remove.remove();
  refs.remove.addEventListener("click", () => {
    removeTune(repertoire, tune.id);
    save();
  });
  if (ownTune) refs.missing.replaceWith(createOwnedTag(ownTune));
  refs.title.addEventListener("click", () => {
    stopPlayback();
    official.openTuneId = official.openTuneId === tune.id ? null : tune.id;
    draw();
  });
  if (official.openTuneId === tune.id) {
    const importLabel = ownTune ? "＋ Importer cette version" : "＋ Importer";
    card.append(createOpenTune(tune, { importLabel, owner }).content);
  }
  return card;
}
