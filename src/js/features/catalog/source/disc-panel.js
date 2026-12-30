/** Choix d'un disque : ceux où l'on joue ce morceau, tous les autres, ou écrit à la main. */
import { getDiscFinder } from "../../../bridges/discography.js";
import { addOptions } from "../../../shared/dom.js";
import { render } from "../templates.js";
import { bindField, fillFields } from "./fields.js";

const TYPING_DELAY = 200;
const NAME_SEPARATOR = " / ";

export function createDiscPanel(tune, draft) {
  const { content, refs } = render("source-disc");
  const { search, list, artist, album, track, tracks } = refs;
  const finder = getDiscFinder();
  let tuneDiscs = [];
  let typing = 0;
  let request = 0;

  bindField(artist, draft, "a");
  bindField(album, draft, "t");
  bindField(track, draft, "n");
  tracks.addEventListener("change", () => fillFields(draft, { n: [track, tracks.value] }));
  search.addEventListener("input", () => {
    clearTimeout(typing);
    typing = setTimeout(showFound, TYPING_DELAY);
  });
  for (const input of [artist, album]) input.addEventListener("change", showTracks);
  start();
  showTracks();
  return content;

  async function start() {
    tuneDiscs = await finder.listTuneDiscs(tune).catch(() => []);
    if (!search.value) showDiscs(tuneDiscs);
  }

  /** Les disques où ce morceau est joué viennent d'abord : leur piste est déjà connue. */
  async function showFound() {
    const text = search.value.trim();
    if (!text) {
      showDiscs(tuneDiscs);
      return;
    }
    request += 1;
    const current = request;
    const found = await finder.searchDiscs(text).catch(() => []);
    if (current !== request) return;
    const isSame = (a, b) => a.artist === b.artist && a.title === b.title;
    const withTune = tuneDiscs.filter((disc) => found.some((other) => isSame(disc, other)));
    const others = found.filter((disc) => !withTune.some((other) => isSame(disc, other)));
    showDiscs([...withTune, ...others]);
    if (!found.length) list.append("Aucun résultat.");
  }

  function showDiscs(discs) {
    list.replaceChildren(...discs.map(createChoice));
  }

  function createChoice(disc) {
    const { button, ...names } = render("source-disc-choice").refs;
    names.album.textContent = disc.title || "?";
    names.artist.textContent = disc.artist;
    if (disc.number) names.track.textContent = `Piste ${disc.number}`;
    else names.trackBox.remove();
    button.addEventListener("click", () => {
      for (const other of list.children) other.classList.toggle("p", other === button);
      const { artist: by, title, number } = disc;
      const texts = { a: [artist, by], t: [album, title], n: [track, number && String(number)] };
      fillFields(draft, texts);
      showTracks();
    });
    return button;
  }

  /** Liste des pistes, si ce disque est dans la discographie. */
  async function showTracks() {
    const { a: by = "", t: title = "" } = draft;
    const found = title ? await finder.listDiscTracks({ artist: by, title }).catch(() => []) : [];
    if (title !== (draft.t || "") || by !== (draft.a || "")) return;
    tracks.hidden = !found.length;
    tracks.replaceChildren(new Option("Choisir la piste…", ""));
    addOptions(
      tracks,
      found.map(({ number, names }) => ({
        value: number,
        label: `${number} · ${names.join(NAME_SEPARATOR)}`,
      })),
    );
    if (found.some(({ number }) => number === draft.n)) tracks.value = draft.n;
  }
}
