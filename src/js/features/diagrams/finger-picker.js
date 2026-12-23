/** Petite bulle pour changer le doigt d'une corde. */
import { chooseFinger, getFingerLabel, getFingering } from "./finger-store.js";
import { THUMB } from "./fingering.js";
import { setCssVariables } from "../../shared/dom.js";
import { render } from "./templates.js";

const MARGIN = 6;

export function openFingerPicker(cell, string, { editor, box, redraw }) {
  box.querySelector(".chord-finger-picker")?.remove();
  const { frets } = editor;
  const current = getFingering(frets).fingers[string];
  const { refs } = render("finger-picker");
  refs.title.textContent = `Doigt pour la corde ${frets.length - string}`;
  for (let finger = 1; finger <= THUMB; finger++) {
    const button = document.createElement("button");
    button.textContent = getFingerLabel(finger);
    button.title = finger === THUMB ? "Pouce" : `Doigt ${finger}`;
    button.classList.toggle("p", finger === current);
    button.addEventListener("click", () => {
      chooseFinger(frets, string, finger);
      redraw();
    });
    refs.fingers.append(button);
  }
  box.append(refs.picker);
  placeUnder(refs.picker, cell, box);
  closeOnOutsideClick(refs.picker, box);
}

/** Sous la case, sans sortir de la fenêtre. */
function placeUnder(picker, cell, box) {
  const target = cell.getBoundingClientRect();
  const frame = box.getBoundingClientRect();
  const centered = target.left - frame.left + (target.width - picker.offsetWidth) / 2;
  const rightmost = box.clientWidth - picker.offsetWidth - MARGIN;
  setCssVariables(picker, {
    "--left": `${Math.max(MARGIN, Math.min(rightmost, centered))}px`,
    "--top": `${target.bottom - frame.top + box.scrollTop + 8}px`,
  });
}

function closeOnOutsideClick(picker, box) {
  const closeIfOutside = (event) => {
    if (picker.contains(event.target) || event.target.closest(".chord-cell")) return;
    picker.remove();
    box.removeEventListener("click", closeIfOutside);
  };
  box.addEventListener("click", closeIfOutside);
}
