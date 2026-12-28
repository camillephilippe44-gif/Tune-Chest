/** Champ « minutes : secondes ». */
import { loadTemplates } from "../dom.js";
import { padSeconds, toMinutes, toSeconds } from "./duration.js";
import html from "./duration-field.html";

const render = loadTemplates(html);

/**
 * `onInput(seconds)` à chaque chiffre ; `onDone` quand on quitte le champ, pas en passant des
 * minutes aux secondes ; `usual` : la durée d'origine, montrée en gris. `onInput` reçoit aussi `true`
 * si les deux cases sont vides ; `isZeroShown` : une durée de zéro s'écrit au lieu de rester vide.
 */
export function createDurationField(
  value,
  { onInput, onDone = () => {}, usual = 0, isZeroShown = false },
) {
  const { content, refs } = render("duration-field");
  if (value || (isZeroShown && value === 0)) {
    refs.minutes.value = toMinutes(value);
    refs.seconds.value = padSeconds(value);
  }
  if (usual) {
    refs.minutes.placeholder = toMinutes(usual);
    refs.seconds.placeholder = padSeconds(usual);
  }
  refs.field.addEventListener("input", () => {
    const { minutes, seconds } = refs;
    onInput(toSeconds(minutes.value, seconds.value), !minutes.value && !seconds.value);
  });
  refs.field.addEventListener("change", () => refs.field.classList.add("is-changed"));
  refs.field.addEventListener("focusout", ({ relatedTarget }) => {
    const isLeaving = !refs.field.contains(relatedTarget);
    if (isLeaving && refs.field.classList.contains("is-changed")) onDone();
  });
  return content;
}
