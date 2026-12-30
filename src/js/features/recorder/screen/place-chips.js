/** Un bouton par rangement (session, groupe, cours), avec le nombre d'enregistrements. */
import { getCurrentPlace, getPlace, getPlaceName, NO_PLACE } from "../place-of.js";
import { render } from "./templates.js";

export const ALL = "*";

/** Choix gardé jusqu'à la fermeture de l'appli, ou jusqu'à ce qu'on change de groupe. */
let chosen = null;
let chosenFrom = null;

/** Au départ, ce qui va avec l'appli ouverte ; tout, s'il n'y a encore rien. */
function getChosen(counts) {
  const current = getCurrentPlace();
  if (chosenFrom !== current) chosen = null;
  chosenFrom = current;
  if (chosen === ALL || counts.has(chosen)) return chosen;
  return current && counts.has(current) ? current : ALL;
}
export const showAllPlaces = () => {
  chosenFrom = getCurrentPlace();
  chosen = ALL;
};

function countPlaces(recordings) {
  const counts = new Map();
  for (const place of recordings.map(getPlace)) counts.set(place, (counts.get(place) || 0) + 1);
  return counts;
}

/** Rend `{ row, isShown(enregistrement) }` ; `row` est vide s'il n'y a rien à choisir. */
export function createPlaceChips(recordings, onChange) {
  const counts = countPlaces(recordings);
  const isShown = (recording) => [ALL, getPlace(recording)].includes(getChosen(counts));
  if ([...counts.keys()].every((place) => place === NO_PLACE)) return { row: "", isShown };

  const { row } = render("place-chips").refs;
  const isFirst = (place) => place === getCurrentPlace();
  const named = [...counts]
    .filter(([place]) => place !== NO_PLACE)
    .sort(([a], [b]) => isFirst(b) - isFirst(a));
  const chips = [[ALL, recordings.length], ...named];
  if (counts.has(NO_PLACE)) chips.push([NO_PLACE, counts.get(NO_PLACE)]);
  const buttons = chips.map(([place, count]) => {
    const { chip, name, number } = render("place-chip").refs;
    name.textContent = place === ALL ? "Tous" : getPlaceName(place);
    number.textContent = count;
    chip.addEventListener("click", () => {
      chosen = place;
      show();
      onChange();
    });
    return { place, chip };
  });
  const show = () => {
    for (const { place, chip } of buttons) {
      const isOn = place === getChosen(counts);
      chip.classList.toggle("on", isOn);
      chip.setAttribute("aria-pressed", isOn);
    }
  };
  row.append(...buttons.map(({ chip }) => chip));
  show();
  return { row, isShown };
}
