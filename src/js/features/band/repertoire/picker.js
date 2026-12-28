/**
 * Fenêtre qui choisit des morceaux ou des suites : dans ma collection, celle d'un membre, ou
 * (pour un set) le répertoire du groupe.
 */
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { addOptions, openDialog, setCssVariables } from "../../../shared/dom.js";
import { getSets, getTunes, normalizeTitle, saveData, translate } from "../../../bridges/common.js";
import { getRhythmColor } from "../../../bridges/tune.js";
import { createMessage, render } from "../templates.js";
import { mountChoice } from "../choice.js";
import { loadCatalogs } from "./catalogs.js";
import { addBandTune, addSet, findBandTune, MEDLEY, toSetItem, UNKNOWN } from "./sets.js";

export const TUNES = "t";
export const SETS = "s";
const OWN = "me";
const BAND = "rt";
const MAX_SHOWN = 200;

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

  refs.title.textContent = onTunes ? "Ajouter au set" : TITLES[kind];
  if (isReplacing) refs.title.textContent = "Mettre à la place";
  refs.close.addEventListener("click", close);
  if (onTunes && !isReplacing) {
    mountChoice(refs.kinds, kind, (newKind) => {
      shownKind = newKind;
      if (newKind === SETS && refs.collection.value === BAND) refs.collection.value = OWN;
      draw();
    });
  } else refs.kinds.remove();
  if (!onTunes) refs.bandChoice.remove();
  else if (!band.rt.length) refs.collection.value = OWN;
  refs.search.addEventListener("input", draw);
  refs.collection.addEventListener("change", draw);
  draw();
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
  }

  function draw() {
    const collection = collections[refs.collection.value] || {};
    const text = normalizeTitle(refs.search.value);
    const choices = shownKind === SETS ? findSets(collection, text) : findTunes(collection, text);
    refs.choices.replaceChildren(...choices.slice(0, MAX_SHOWN).map(createChoice));
    if (choices.length > MAX_SHOWN) {
      refs.choices.append(createMessage("Liste limitée à 200 : précise la recherche."));
    }
    if (!choices.length) refs.choices.append(createMessage("Rien à afficher ici."));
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
