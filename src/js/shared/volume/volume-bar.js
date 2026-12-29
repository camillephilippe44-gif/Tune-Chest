/**
 * Petite barre de volume, à côté du minutage dans tous les lecteurs. Dessinée comme la barre de
 * lecture (js/shared/mini-transport/) : sur iPhone, le doigt n'a pas à viser le curseur.
 */
import { loadTemplates, updateCssVariables } from "../dom.js";
import { getVolume, LOUDEST, saveVolume } from "./volume-setting.js";
import html from "./volume-bar.html";

const render = loadTemplates(html);

/** Barres à l'écran : elles montrent toutes le même volume. */
const shownBars = new Set();

function refreshBars() {
  for (const shown of shownBars) {
    if (shown.bar.isConnected) shown.show();
    else shownBars.delete(shown);
  }
}

/** `onChange` : appelée après chaque changement ; elle lit `getVolume`. `max` : 1 ou 2. */
export function createVolumeBar(onChange, { max = LOUDEST } = {}) {
  const { bar, track, input } = render("volume-bar").refs;
  input.max = String(max);
  let isDragging = false;

  const show = () => {
    const volume = Math.min(max, getVolume());
    input.value = String(volume);
    input.setAttribute("aria-valuetext", `${Math.round(volume * 100)} %`);
    bar.title = `Volume : ${Math.round(volume * 100)} %`;
    updateCssVariables(track, { "--part": String(volume / max) });
  };
  const change = (volume) => {
    saveVolume(volume);
    refreshBars();
    show();
    onChange();
  };
  const follow = ({ clientX }) => {
    const { left, width } = track.getBoundingClientRect();
    change(Math.max(0, Math.min(1, (clientX - left) / width)) * max);
  };
  bar.addEventListener("pointerdown", (event) => {
    isDragging = true;
    bar.setPointerCapture(event.pointerId);
    follow(event);
  });
  bar.addEventListener("pointermove", (event) => isDragging && follow(event));
  const stop = () => {
    isDragging = false;
    // Sur iPhone, seule la fin du toucher autorise à ouvrir une sortie audio.
    onChange();
  };
  bar.addEventListener("pointerup", stop);
  bar.addEventListener("pointercancel", stop);
  // Au clavier et avec VoiceOver.
  input.addEventListener("input", () => change(Number(input.value)));

  shownBars.add({ bar, show });
  show();
  return bar;
}
