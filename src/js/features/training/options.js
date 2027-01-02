/** Réglages moins courants : décompte, accords, de plus en plus vite, vitesse d'un seul morceau. */
import { displayTitle } from "../../bridges/common.js";
import { createMelodyButton, getCountInButton, hasAccompaniment } from "../../bridges/training.js";
import { changeTraining, training } from "./state.js";
import { render } from "./templates.js";

const OWN_SPEED = { min: 50, max: 150, step: 5 };

/** `onChange` : la lecture en cours ne correspond plus aux réglages. */
export function fillOptions(container, pieces, onChange) {
  const { content, refs } = render("training-options");
  const isSet = pieces.length > 1;
  refs.countIn.replaceWith(getCountInButton());
  if (pieces.some(({ tune }) => hasAccompaniment(tune))) {
    refs.melody.replaceWith(createMelodyButton());
    showChords(refs.chords);
    refs.chords.addEventListener("click", () => {
      changeTraining({ hasChords: !training.hasChords });
      showChords(refs.chords);
      onChange();
    });
  } else {
    refs.melody.remove();
    refs.chords.remove();
  }
  // Un set de céilí a déjà le tempo de chaque figure.
  if (pieces[0].turns) {
    refs.phrases.remove();
    refs.ownSpeeds.remove();
  } else if (isSet) {
    refs.phrases.remove();
    refs.speedRows.replaceChildren(...pieces.map((piece) => createOwnSpeed(piece, onChange)));
  } else refs.ownSpeeds.remove();
  container.replaceChildren(content);
  bindSettings(container, onChange);
}

function showChords(button) {
  button.setAttribute("aria-pressed", String(training.hasChords));
  button.classList.toggle("p", training.hasChords);
}

function bindSettings(container, onChange) {
  const showDetails = () => {
    for (const details of container.querySelectorAll("[data-shown-with]")) {
      details.hidden = !training[details.dataset.shownWith];
    }
  };
  for (const input of container.querySelectorAll("[data-setting]")) {
    const { setting } = input.dataset;
    const isBox = input.type === "checkbox";
    if (isBox) input.checked = training[setting];
    else input.value = training[setting];
    input.addEventListener("change", () => {
      const value = Math.max(input.min, Math.min(input.max, Number(input.value) || 0));
      if (!isBox) input.value = value;
      changeTraining({ [setting]: isBox ? input.checked : value });
      showDetails();
      onChange();
    });
  }
  showDetails();
}

function createOwnSpeed(piece, onChange) {
  const { row, title, slower, value, faster } = render("training-own-speed").refs;
  title.textContent = displayTitle(piece.tune.title);
  const show = () => {
    value.textContent = `${piece.speed} %`;
    row.classList.toggle("is-changed", piece.speed !== 100);
  };
  const change = (step) => {
    const speed = Math.max(OWN_SPEED.min, Math.min(OWN_SPEED.max, piece.speed + step));
    piece.speed = speed;
    piece.onSpeed(speed);
    show();
    onChange();
  };
  slower.addEventListener("click", () => change(-OWN_SPEED.step));
  faster.addEventListener("click", () => change(OWN_SPEED.step));
  show();
  return row;
}
