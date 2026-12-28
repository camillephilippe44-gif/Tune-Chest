/** Mon capo pour chaque morceau d'un set, avec la tonalité que je joue. */
import { addOptions, loadTemplates } from "../dom.js";
import html from "./capo-choice.html";

const LAST_FRET = 11;
const render = loadTemplates(html);

/** `tunes` : `[{ id, title, key, capo }]` ; `onChoose(id, fret)`. */
export const createCapoChoices = (tunes, onChoose) =>
  tunes.map((tune) => createCapoChoice(tune, onChoose));

function createCapoChoice({ id, title, key, capo }, onChoose) {
  const { content, refs } = render("capo-choice");
  refs.title.textContent = title;
  refs.key.textContent = key;
  const frets = Array.from({ length: LAST_FRET }, (_, index) => String(index + 1));
  addOptions(
    refs.capo,
    frets.map((fret) => ({ value: fret, label: `Capo ${fret}` })),
  );
  refs.capo.value = capo || "";
  refs.capo.addEventListener("change", () => onChoose(id, Number(refs.capo.value)));
  return content;
}
