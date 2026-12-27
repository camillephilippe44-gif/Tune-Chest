/** Champ d'un lieu : propose les communes et adresses trouvées, et les derniers lieux utilisés. */
import { searchPlaces } from "../../../services/road-distance.js";
import { render } from "../templates.js";

const TYPING_PAUSE_MS = 450;
const SHORTEST_SEARCH = 3;

export function mountPlaceField(input, list, { place, recentPlaces, onChoose, onType }) {
  let chosen = place || null;
  let timer = null;
  let request = 0;
  input.value = chosen?.n || "";

  input.addEventListener("focus", () => {
    if (!input.value) showPlaces(recentPlaces);
  });
  input.addEventListener("input", () => {
    // Un nom écrit à la main est gardé, même sans lieu trouvé.
    chosen = input.value.trim() ? { n: input.value.trim() } : null;
    onType();
    clearTimeout(timer);
    request++;
    if (input.value.trim().length < SHORTEST_SEARCH) showPlaces([]);
    else timer = setTimeout(() => search(input.value.trim()), TYPING_PAUSE_MS);
  });
  return { getPlace: () => chosen, setPlace, search: suggest };

  function setPlace(newPlace) {
    chosen = newPlace || null;
    input.value = chosen?.n || "";
    showPlaces([]);
  }

  function suggest(text) {
    chosen = { n: text };
    input.value = text;
    return search(text);
  }

  async function search(text) {
    const current = ++request;
    const known = recentPlaces.filter(({ n }) => n.toLowerCase().startsWith(text.toLowerCase()));
    try {
      const found = await searchPlaces(text);
      const names = known.map(({ n }) => n);
      if (current !== request) return;
      showPlaces([...known, ...found.filter(({ n }) => !names.includes(n))]);
    } catch (error) {
      console.warn("Lieux introuvables", error);
      if (current === request) showPlaces(known);
    }
  }

  function showPlaces(places) {
    list.replaceChildren(...places.map(createChoice));
  }

  function createChoice(proposed) {
    const { content, refs } = render("place-choice");
    refs.choose.textContent = `📍 ${proposed.n}`;
    refs.choose.addEventListener("click", () => {
      setPlace(proposed);
      onChoose();
    });
    return content;
  }
}
