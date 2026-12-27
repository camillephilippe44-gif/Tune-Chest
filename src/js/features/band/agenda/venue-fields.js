/** Champs « Lieu » et « Adresse » : proposent les lieux du groupe, puis ceux trouvés en ligne. */
import { searchAddresses, searchVenues } from "../../../services/address-search.js";
import { render } from "../templates.js";
import { matchKnownVenues } from "./known-venues.js";

const TYPING_PAUSE_MS = 450;
const SHORTEST_SEARCH = 3;

/** `refs` : `{ place, placeChoices, address, addressChoices }`. */
export function mountVenueFields(refs, band) {
  mountSuggestions(refs.place, refs.placeChoices, {
    findKnown: (text) => matchKnownVenues(band, text),
    search: searchVenues,
    onChoose({ name, address }) {
      refs.place.value = name;
      refs.address.value = address;
      refs.addressChoices.replaceChildren();
    },
  });
  mountSuggestions(refs.address, refs.addressChoices, {
    findKnown: () => [],
    search: searchAddresses,
    onChoose({ address }) {
      refs.address.value = address;
    },
  });
}

/** `findKnown` répond tout de suite, `search` après une petite pause dans la frappe. */
function mountSuggestions(input, list, { findKnown, search, onChoose }) {
  let timer = null;
  let request = 0;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    request++;
    const text = input.value.trim();
    const known = text.length < SHORTEST_SEARCH ? [] : findKnown(text);
    show(known);
    if (text.length >= SHORTEST_SEARCH)
      timer = setTimeout(() => find(text, known), TYPING_PAUSE_MS);
  });

  async function find(text, known) {
    const current = ++request;
    try {
      const found = await search(text);
      if (current !== request) return;
      const isNew = ({ address }) => !known.some((venue) => venue.address === address);
      show([...known, ...found.filter(isNew)]);
    } catch (error) {
      // Sans connexion, on écrit le lieu à la main.
      console.warn("Lieux introuvables", error);
    }
  }

  function show(venues) {
    list.replaceChildren(...venues.map(createChoice));
  }

  function createChoice(venue) {
    const { content, refs } = render("place-choice");
    refs.choose.textContent = `📍 ${[venue.name, venue.address].filter(Boolean).join(" · ")}`;
    refs.choose.addEventListener("click", () => {
      request++;
      onChoose(venue);
      show([]);
    });
    return content;
  }
}
