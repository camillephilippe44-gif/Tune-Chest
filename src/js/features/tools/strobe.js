/** Bandes du stroboscope : elles glissent à droite si c'est trop haut, à gauche si c'est trop bas. */
import { setCssVariables } from "../../shared/dom.js";
import { createStrobeMeter } from "./strobe-meter.js";
import { render } from "./templates.js";

const IN_TUNE_CENTS = 1;
/** Le nombre affiché change quatre fois par seconde : on peut le lire. */
const NUMBER_PERIOD_MS = 250;
const LONGEST_FRAME_S = 0.1;

/**
 * Ajoute les bandes à `container` ; `onCents(écart ou null)` est appelée quatre fois par seconde.
 * Rend `{ aim(fréquence visée, ou 0), read(échantillons, débit) }`.
 */
export function createStrobe(container, onCents) {
  const { refs } = render("tuner-strobe");
  const { strobe } = refs;
  const bands = [refs.first, refs.second, refs.third].map((element) => ({ element, shift: 0 }));
  let target = 0;
  let meter = null;
  let latestFrame = 0;
  let latestNumber = 0;
  container.append(strobe);

  const moveBands = (seconds) => {
    for (const [index, { drift, strength }] of meter.getBands().entries()) {
      const band = bands[index];
      band.shift = (band.shift + drift * seconds) % 1;
      setCssVariables(band.element, { "--shift": band.shift, "--strength": strength });
    }
  };
  const showNumber = () => {
    const cents = meter.getCents();
    strobe.classList.toggle("is-in-tune", isInTune(cents));
    onCents(cents);
  };
  const draw = (now) => {
    if (!strobe.isConnected) return;
    requestAnimationFrame(draw);
    const seconds = Math.min(LONGEST_FRAME_S, (now - latestFrame) / 1000);
    latestFrame = now;
    strobe.classList.toggle("is-silent", !meter);
    if (!meter) return;
    moveBands(seconds);
    if (now - latestNumber < NUMBER_PERIOD_MS) return;
    latestNumber = now;
    showNumber();
  };
  // L'écran n'est posé dans la page qu'après sa préparation.
  setTimeout(() => requestAnimationFrame(draw));

  return {
    aim(frequency) {
      target = frequency;
      if (!frequency) meter = null;
    },
    read(samples, sampleRate) {
      if (!target) return;
      if (meter?.target !== target) meter = createStrobeMeter(target, sampleRate);
      meter.read(samples);
    },
  };
}

export const isInTune = (cents) => cents !== null && Math.abs(cents) < IN_TUNE_CENTS;
