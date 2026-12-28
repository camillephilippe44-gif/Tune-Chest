/** Sous une piste : la tonalité du morceau, et où le ranger. */
import { addOptions } from "../../../../shared/dom.js";
import { notify, translate } from "../../../../bridges/common.js";
import { findOwnTune } from "../add-tune.js";
import { hearKey, isSameTonic, listKeys } from "../played-key.js";
import { render } from "./templates.js";

const LEARN = "learn";
const CATALOGUE = "cat";
const UNCHANGED = "";
const LEARN_OPTION = { value: LEARN, label: "📚 À apprendre" };
const HEAR_LABEL = "👂 Trouver la tonalité jouée";

/**
 * `track` : la piste ; `onChange()` : la tonalité a changé.
 * Rend `{ element, show(entry, candidate, chosenKey), hide(), hear(), read() }`.
 */
export function createDestination(recording, track, onChange) {
  const { refs } = render("destination");
  const state = { refs, recording, track, onChange, entry: null, candidate: null };
  refs.key.addEventListener("change", () => {
    showPlace(state);
    onChange();
  });
  refs.hear.addEventListener("click", () => hear(state));
  return {
    element: refs.destination,
    show: (entry, candidate, chosenKey) => show(state, entry, candidate, chosenKey),
    hear: () => hear(state),
    hide() {
      state.entry = null;
      refs.destination.hidden = true;
    },
    read: () => read(state),
  };
}

/** `entry` : le morceau proposé (voir tune-pool.js) ; `chosenKey` : tonalité déjà validée. */
function show(state, entry, candidate, chosenKey) {
  const { refs } = state;
  Object.assign(state, { entry, candidate });
  refs.destination.hidden = !entry;
  if (!entry) return;
  fillKeys(state, chosenKey || candidate?.h || entry.key);
  showPlace(state);
}

/** D'abord la tonalité de la partition et celle qu'on entend, puis les autres. */
function fillKeys({ refs, entry, candidate }, wantedKey) {
  const heardKey = candidate?.h;
  const keys = listKeys(entry.key);
  const isWritten = (key) => isSameTonic(key, entry.key);
  const isHeard = (key) => Boolean(heardKey) && isSameTonic(key, heardKey);
  const describe = (key) => {
    const facts = [isHeard(key) && "jouée ici", isWritten(key) && "partition"].filter(Boolean);
    return [key, ...facts.map(translate)].join(" · ");
  };
  const getRank = (key) => (isHeard(key) ? 0 : isWritten(key) ? 1 : 2);
  const sorted = [...keys].sort((a, b) => getRank(a) - getRank(b));
  refs.key.replaceChildren();
  addOptions(
    refs.key,
    sorted.map((key) => ({ value: key, label: describe(key) })),
  );
  refs.key.value = keys.find((key) => isSameTonic(key, wantedKey)) || "";
  refs.keyField.hidden = !keys.length;
  refs.hear.hidden = !keys.length || Boolean(heardKey);
}

/** Déjà dans le catalogue dans cette tonalité : on le dit, et on le laisse où il est. */
function showPlace({ refs, entry }) {
  const own = findOwnTune(entry, refs.key.value || undefined);
  const former = refs.place.value;
  const options = own
    ? [{ value: UNCHANGED, label: "✓ Déjà dans Mes morceaux" }, LEARN_OPTION]
    : [LEARN_OPTION, { value: CATALOGUE, label: "🎵 Mes morceaux" }];
  refs.place.replaceChildren();
  addOptions(
    refs.place,
    options.map(({ value, label }) => ({ value, label: translate(label) })),
  );
  if (!own && former === CATALOGUE) refs.place.value = CATALOGUE;
  refs.placeField.hidden = Boolean(own?.learn);
  refs.known.hidden = !own?.learn;
}

async function hear(state) {
  const { refs, recording, track, entry, candidate, onChange } = state;
  if (!entry || refs.hear.disabled) return;
  refs.hear.disabled = true;
  refs.hear.textContent = translate("👂 Écoute…");
  const key = await hearKey(recording, track, entry);
  refs.hear.disabled = false;
  refs.hear.textContent = translate(HEAR_LABEL);
  // On a pu choisir un autre morceau pendant l'écoute.
  if (state.entry !== entry) return;
  if (!key) {
    notify("Pas assez de notes nettes pour trouver la tonalité.");
    return;
  }
  if (candidate) candidate.h = key;
  fillKeys(state, key);
  showPlace(state);
  onChange();
}

/** Rend `{ key, isToLearn }`, ou rien tant que le morceau n'est pas chargé. */
function read({ refs, entry }) {
  if (!entry) return {};
  const isToLearn = !refs.placeField.hidden && refs.place.value === LEARN;
  return { key: refs.key.value || undefined, isToLearn };
}
