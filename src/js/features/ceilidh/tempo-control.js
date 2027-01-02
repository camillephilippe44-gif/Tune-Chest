/** Tempo d'une figure : −, le nombre à changer, ＋. */
import { getTempo, setTempo } from "./model/tempos.js";
import { render } from "./templates.js";

const STEP = 2;

/** `onChange` enregistre. */
export function createTempoControl(figure, setName, onChange) {
  const { content, refs } = render("figure-tempo");
  const show = () => {
    refs.tempo.value = getTempo(figure, setName);
  };
  const change = (tempo) => {
    setTempo(figure, setName, tempo);
    show();
    onChange();
  };
  refs.slower.addEventListener("click", () => change(getTempo(figure, setName) - STEP));
  refs.faster.addEventListener("click", () => change(getTempo(figure, setName) + STEP));
  refs.tempo.addEventListener("change", () => change(refs.tempo.value));
  show();
  return content;
}
