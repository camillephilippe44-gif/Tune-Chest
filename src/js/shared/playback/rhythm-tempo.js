/** Tempo choisi pour chaque rythme, gardé sur l'appareil, et son curseur sur les écrans. */
import { clampTempo, getFamily, readRhythmTempo, TEMPO } from "../../core/rhythm-tempos.js";
import { loadTemplates } from "../dom.js";
import { readSetting, writeSetting } from "../storage.js";
import template from "./tempo-control.html";

const TEMPOS = "tc_rtp";
const render = loadTemplates(template);
const tempos = readSetting(TEMPOS, {}) || {};

export const getRhythmTempo = (family) => clampTempo(tempos[family] || getFamily(family).tempo);

/** Tous les curseurs du même rythme suivent. */
export function setRhythmTempo(family, tempo) {
  tempos[family] = clampTempo(tempo);
  writeSetting(TEMPOS, tempos);
  for (const control of document.querySelectorAll(`[data-tempo="${family}"]`)) {
    showTempo(control, tempos[family]);
  }
}

function showTempo(control, tempo) {
  control.querySelector("b").textContent = tempo;
  control.querySelector("input").value = tempo;
}

/** Vitesse d'une partition, en rondes par seconde, au tempo de son rythme. */
export function createSpeedReader(abc) {
  const { family, beat } = readRhythmTempo(abc);
  return () => (getRhythmTempo(family) * beat.length) / 60;
}

/**
 * Curseur du tempo d'une partition : « 127, Jig, noires pointées ». `isSecret` : sans le nom du
 * rythme. `listenToTempo` le fait agir, même s'il est recopié en texte HTML.
 */
export function createTempoControl(abc, { isSecret = false } = {}) {
  const { family, beat } = readRhythmTempo(abc);
  const { control, ...refs } = render("tempo-control").refs;
  control.dataset.tempo = family;
  refs.note.classList.add(`is-${beat.id}`);
  refs.unit.textContent = beat.name;
  if (isSecret) refs.name.remove();
  else refs.rhythm.textContent = getFamily(family).name;
  refs.value.textContent = getRhythmTempo(family);
  refs.slider.min = TEMPO.min;
  refs.slider.max = TEMPO.max;
  refs.slider.dataset.origin = getFamily(family).tempo;
  refs.slider.setAttribute("value", getRhythmTempo(family));
  return control;
}

/** Un curseur par rythme présent dans ces partitions, dans l'ordre où ils arrivent. */
export function createTempoControls(scores) {
  const families = scores.map((abc) => readRhythmTempo(abc).family);
  return scores
    .filter((_, index) => families.indexOf(families[index]) === index)
    .map((abc) => createTempoControl(abc));
}

export function listenToTempo() {
  document.addEventListener("input", ({ target }) => {
    const control = target.closest?.("[data-tempo]");
    if (control) setRhythmTempo(control.dataset.tempo, target.value);
  });
}
