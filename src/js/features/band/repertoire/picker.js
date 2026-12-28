/**
 * Fenêtre qui choisit des morceaux ou des suites : dans ma collection, celle d'un membre, le
 * répertoire du groupe (pour un set), ou partout, avec The Session et les autres bases.
 */
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { addOptions, openDialog, setCssVariables } from "../../../shared/dom.js";
import { getSets, getTunes, normalizeTitle, saveData, translate } from "../../../bridges/common.js";
import { getRhythmColor } from "../../../bridges/tune.js";
import { mountTuneChoice } from "../../../bridges/band.js";
import { createMessage, render } from "../templates.js";
import { mountChoice } from "../choice.js";
import { loadCatalogs } from "./catalogs.js";
import { addBandTune, addSet, findBandTune, MEDLEY, toSetItem, UNKNOWN } from "./sets.js";

export const TUNES = "t";
export const SETS = "s";
const OWN = "me";
const BAND = "rt";
const EVERYWHERE = "all";
const MAX_SHOWN = 200;
/** Partout, nos collections laissent vite la place aux bases. */
const MAX_WITH_DATABASES = 8;
const TYPING_DELAY_MS = 250;

const TITLES = { [TUNES]: "Ajouter des morceaux", [SETS]: "Créer un set depuis une suite" };
const ALREADY_THERE = { [TUNES]: "✓ au répertoire", [SETS]: "✓ dans les sets" };

/**
 * `kind` : TUNES ou SETS. `onTunes` : reçoit les morceaux choisis, pour les mettre dans un set ;
 * sans elle, ils vont dans le répertoire, et une suite devient un nouveau set. `isReplacing` : un
 * seul morceau est choisi, puis la fenêtre se ferme.
 */
export function openPicker(band, { kind = TUNES, isReplacing = false, onTunes, onClose }) {
  const { refs } = render("picker");
  const close = openDialog(refs.dialog, onClose);
  const collections = { [OWN]: { tunes: getTunes(), sets: getSets() }, [BAND]: { tunes: band.rt } };
  const added = new Set();
  let shownKind = kind;
  let typingTimer = null;
  const isEverywhere = () => refs.collection.value === EVERYWHERE;
  const searchDatabases = mountTuneChoice(refs.records, (tune) => {
    const bandTune = addBandTune(band, tune);
    onTunes?.([bandTune]);
    saveData();
    if (isReplacing) close();
  });

  refs.title.textContent = onTunes ? "Ajouter au set" : TITLES[kind];
  if (isReplacing) refs.title.textContent = "Mettre à la place";
  refs.close.addEventListener("click", close);
  if (onTunes && !isReplacing) {
    mountChoice(refs.kinds, kind, (newKind) => {
      shownKind = newKind;
      refs.everywhere.disabled = newKind === SETS;
      const isForTunes = [BAND, EVERYWHERE].includes(refs.collection.value);
      if (newKind === SETS && isForTunes) refs.collection.value = OWN;
      draw();
    });
  } else refs.kinds.remove();
  if (!onTunes) refs.bandChoice.remove();
  if (kind === SETS) refs.everywhere.remove();
  refs.search.addEventListener("input", () => {
    clearTimeout(typingTimer);
    draw();
    typingTimer = setTimeout(drawDatabases, TYPING_DELAY_MS);
  });
  refs.collection.addEventListener("change", () => {
    draw();
    drawDatabases();
  });
  draw();
  drawDatabases();
  addMemberCollections();

  async function addMemberCollections() {
    if (!band.sh) return;
    const catalogs = await loadCatalogs(band).catch(() => []);
    for (const { userId, pseudo, catalog } of catalogs) {
      if (catalog) collections[userId] = catalog;
      const label = catalog ? pseudo : `${pseudo} (${translate("collection non visible")})`;
      addOptions(refs.collection, [{ value: userId, label }]);
      refs.collection.lastElementChild.disabled = !catalog;
    }
    if (isEverywhere() && refs.dialog.isConnected) draw();
  }

  function drawDatabases() {
    const isSearching = isEverywhere() && refs.search.value.trim() !== "";
    refs.databases.hidden = !isSearching;
    searchDatabases(isSearching ? refs.search.value : "");
  }

  /** Partout : le répertoire du groupe, puis les collections, chaque titre une seule fois. */
  function listEverywhere() {
    const seen = new Set();
    const others = Object.entries(collections).filter(([id]) => id !== BAND);
    const all = [...(onTunes ? band.rt : []), ...others.flatMap(([, { tunes = [] }]) => tunes)];
    const isNew = ({ title }) => {
      const name = normalizeTitle(title);
      return !seen.has(name) && seen.add(name);
    };
    return { tunes: all.filter(isNew) };
  }

  function draw() {
    const collection = isEverywhere() ? listEverywhere() : collections[refs.collection.value] || {};
    const text = normalizeTitle(refs.search.value);
    const choices = shownKind === SETS ? findSets(collection, text) : findTunes(collection, text);
    const limit = isEverywhere() && text ? MAX_WITH_DATABASES : MAX_SHOWN;
    refs.choices.replaceChildren(...choices.slice(0, limit).map(createChoice));
    if (choices.length > MAX_SHOWN) {
      refs.choices.append(createMessage("Liste limitée à 200 : précise la recherche."));
    }
    if (!choices.length && !(isEverywhere() && text))
      refs.choices.append(createMessage("Rien à afficher ici."));
  }

  function createChoice(choice) {
    const { content, refs: row } = render("found-tune");
    setCssVariables(row.card, { "--rc": getRhythmColor(choice.rhythm) });
    row.title.textContent = choice.name;
    row.details.textContent = choice.details;
    if (isPresent(choice)) {
      row.present.textContent = onTunes ? "✓ ajouté" : ALREADY_THERE[shownKind];
      row.add.remove();
    } else row.present.remove();
    if (isReplacing) row.add.textContent = "Choisir";
    row.add.addEventListener("click", () => {
      add(choice);
      saveData();
      if (isReplacing) close();
      else draw();
    });
    return content;
  }

  function isPresent({ source, name }) {
    if (onTunes) return added.has(source);
    const title = normalizeTitle(name);
    const names =
      shownKind === SETS ? band.zs.map((set) => set.name || "") : band.rt.map((t) => t.title);
    return names.some((other) => normalizeTitle(other) === title);
  }

  function add({ source, name, tunes }) {
    const bandTunes = tunes.map((tune) => findBandTune(band, tune.id) || addBandTune(band, tune));
    if (onTunes) {
      onTunes(bandTunes);
      added.add(source);
    } else if (shownKind === SETS) addSet(band, name, bandTunes.map(toSetItem));
  }
}

const matches = (title, text) => !text || normalizeTitle(title).includes(text);

const findTunes = ({ tunes = [] }, text) =>
  tunes
    .filter(({ title }) => matches(title, text))
    .sort((a, b) => a.title.localeCompare(b.title))
    .map((tune) => ({
      source: tune,
      name: tune.title,
      details: [tune.rhythm !== UNKNOWN && tune.rhythm, getKeyLabel(tune)]
        .filter(Boolean)
        .join(" · "),
      rhythm: tune.rhythm,
      tunes: [tune],
    }));

function findSets({ tunes = [], sets = [] }, text) {
  const byId = new Map(tunes.map((tune) => [String(tune.id), tune]));
  return sets
    .map((set) => ({ set, found: set.ids.map((id) => byId.get(String(id))).filter(Boolean) }))
    .filter(({ found }) => found.length)
    .filter(
      ({ set, found }) =>
        matches(set.name, text) || found.some(({ title }) => matches(title, text)),
    )
    .map(({ set, found }) => {
      const rhythms = [...new Set(found.map(({ rhythm }) => rhythm))];
      return {
        source: set,
        name: set.name,
        details: found.map(({ title }) => title).join(" → "),
        rhythm: rhythms.length === 1 ? rhythms[0] : MEDLEY,
        tunes: found,
      };
    });
}
