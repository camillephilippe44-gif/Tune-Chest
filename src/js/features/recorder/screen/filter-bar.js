/** Barre de recherche et de filtres, au-dessus des enregistrements. */
import { addOptions } from "../../../shared/dom.js";
import { formatMonth } from "../../../bridges/common.js";
import { getContextLabel } from "../details/details-form.js";
import { findDeviceName } from "../devices/identity.js";
import { listOtherHolders } from "../devices/shared-cards.js";
import { getScan } from "../recognition/scan-store.js";
import {
  HERE,
  isFiltering,
  listChoices,
  matchesFilters,
  NO_FILTERS,
  NONE,
  RECENT,
  sortRecordings,
} from "./list-filters.js";
import { hasRequest } from "./open-cards.js";
import { createPlaceChips, showAllPlaces } from "./place-chips.js";
import { render } from "./templates.js";

const FEWEST_RECORDINGS = 2;
const FIELDS = Object.keys(NO_FILTERS);

/** Choix gardés jusqu'à la fermeture de l'appli. */
let filters = { ...NO_FILTERS };
let order = RECENT;

/**
 * `recordings` : ceux d'ici et les fiches des autres appareils, sans son ;
 * `cards` : élément de chaque enregistrement, par identifiant ; `list` : l'élément qui les contient ;
 * `others` : ce qui suit la liste, caché quand on filtre.
 */
export function createFilterBar(recordings, { cards, list, others }) {
  // Un nouvel enregistrement, ou un son demandé par un autre écran, doit se voir.
  if (hasRequest()) {
    filters = { ...NO_FILTERS };
    showAllPlaces();
  }
  if (recordings.length < FEWEST_RECORDINGS) {
    filters = { ...NO_FILTERS };
    list.append(...recordings.map(({ id }) => cards.get(id)));
    return "";
  }
  const { content, refs } = render("filter-bar");
  fillChoices(refs, recordings);
  const places = createPlaceChips(recordings, applyFilters);
  refs.places.replaceWith(places.row);

  function placeCards() {
    list.append(...sortRecordings(recordings, order).map(({ id }) => cards.get(id)));
  }
  /** Les cartes sont cachées, pas refaites : le son en cours continue. */
  function applyFilters() {
    const now = Date.now();
    const isShown = (one) =>
      places.isShown(one) && matchesFilters(one, filters, { now, scan: getScan(one.id) });
    const shown = new Set(recordings.filter(isShown).map(({ id }) => id));
    for (const [id, card] of cards) card.hidden = !shown.has(id);
    const isOn = isFiltering(filters);
    refs.result.hidden = !isOn;
    refs.count.textContent = shown.size ? `${shown.size} / ${recordings.length}` : "";
    refs.nothing.hidden = shown.size > 0;
    others.hidden = isOn;
    for (const name of FIELDS) refs[name].classList.toggle("on", Boolean(filters[name]));
  }
  const showValues = () => {
    for (const name of FIELDS) refs[name].value = filters[name];
  };

  for (const name of FIELDS) {
    refs[name].addEventListener("input", () => {
      filters[name] = refs[name].value.trim();
      applyFilters();
    });
  }
  refs.order.addEventListener("change", () => {
    order = refs.order.value;
    placeCards();
  });
  refs.clear.addEventListener("click", () => {
    filters = { ...NO_FILTERS };
    showValues();
    applyFilters();
  });
  refs.order.value = order;
  showValues();
  // Un lieu ou un mois a pu disparaître avec son dernier enregistrement.
  for (const name of FIELDS) filters[name] = refs[name].value;
  showValues();
  placeCards();
  applyFilters();
  return content;
}

function fillChoices(refs, recordings) {
  const { contexts, places, months } = listChoices(recordings);
  addOptions(
    refs.context,
    contexts.map((context) => ({ value: context, label: getContextLabel(context) })),
  );
  addOptions(refs.place, places);
  addOptions(
    refs.period,
    months.map((month) => ({ value: month, label: formatMonth(`${month}-01`) })),
  );
  addOptions(refs.context, [{ value: NONE, label: "Sans contexte" }]);
  addOptions(refs.place, [{ value: NONE, label: "Sans lieu" }]);
  const holders = new Set(recordings.filter(({ blob }) => !blob).flatMap(listOtherHolders));
  addOptions(refs.device, [
    { value: HERE, label: "Son présent ici" },
    ...[...holders].map((id) => ({ value: id, label: findDeviceName(id) })),
  ]);
  refs.device.hidden = !holders.size;
  refs.context.hidden = !contexts.length;
  refs.place.hidden = !places.length;
}
