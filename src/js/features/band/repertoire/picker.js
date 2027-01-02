/**
 * Fenêtre qui choisit des morceaux ou des suites : dans ma collection, celle d'un membre, le
 * répertoire du groupe (pour un set), ou partout, avec The Session et les autres bases.
 */
import { getFirstName } from "../first-names.js";
import { addOptions, openDialog, setCssVariables } from "../../../shared/dom.js";
import { getSets, getTunes, normalizeTitle, saveData, translate } from "../../../bridges/common.js";
import { getRhythmColor } from "../../../bridges/tune.js";
import { createMessage, render } from "../templates.js";
import { mountChoice } from "../../../shared/choice.js";
import { loadCatalogs } from "./catalogs.js";
import {
  describeTune,
  MAX_SHOWN,
  MAX_WITH_DATABASES,
  mergeTunes,
  mountDatabases,
} from "./everywhere.js";
import { addBandTune, addSet, findBandTune, MEDLEY, toSetItem } from "./sets.js";

export const TUNES = "t";
export const SETS = "s";
const OWN = "me";
const BAND = "rt";
const EVERYWHERE = "all";

const TITLES = { [TUNES]: "Ajouter des morceaux", [SETS]: "Ajouter une de mes suites" };
const ALREADY_THERE = { [TUNES]: "✓ au répertoire", [SETS]: "✓ dans les suites" };

/**
 * `kind` : TUNES ou SETS. `onTunes` : reçoit les morceaux choisis, pour les mettre dans un set ;
 * sans elle, ils vont dans le répertoire, et une suite devient un nouveau set. `isReplacing` : un
 * seul morceau est choisi, puis la fenêtre se ferme.
 */
export function openPicker(
  band,
  { kind = TUNES, isReplacing = false, query = "", onTunes, onClose },
) {
  const { refs } = render("picker");
  const close = openDialog(refs.dialog, onClose);
  const collections = { [OWN]: { tunes: getTunes(), sets: getSets() }, [BAND]: { tunes: band.rt } };
  const added = new Set();
  let shownKind = kind;
  const isEverywhere = () => refs.collection.value === EVERYWHERE;
  const searchDatabases = mountDatabases(refs, (tune) => {
    const bandTune = addBandTune(band, tune);
    onTunes?.([bandTune]);
    saveData();
    if (isReplacing) close();
  });
  const drawDatabases = (options) =>
    searchDatabases(isEverywhere() ? refs.search.value : "", options);

  refs.title.textContent = onTunes ? "Ajouter à la suite" : TITLES[kind];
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
    draw();
    drawDatabases({ isTyping: true });
  });
  refs.collection.addEventListener("change", () => {
    draw();
    drawDatabases();
  });
  refs.search.value = query;
  draw();
  drawDatabases();
  addMemberCollections();

  async function addMemberCollections() {
    if (!band.sh) return;
    const catalogs = await loadCatalogs(band).catch(() => []);
    for (const { userId, pseudo, catalog } of catalogs) {
      const name = getFirstName(pseudo);
      if (catalog) collections[userId] = catalog;
      const label = catalog ? name : `${name} (${translate("collection non visible")})`;
      addOptions(refs.collection, [{ value: userId, label }]);
      refs.collection.lastElementChild.disabled = !catalog;
    }
    if (isEverywhere() && refs.dialog.isConnected) draw();
  }

  /** Partout : le répertoire du groupe, puis les collections. */
  function listEverywhere() {
    const others = Object.entries(collections).filter(([id]) => id !== BAND);
    const lists = others.map(([, { tunes = [] }]) => tunes);
    return { tunes: mergeTunes([onTunes ? band.rt : [], ...lists]) };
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
      details: describeTune(tune),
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
