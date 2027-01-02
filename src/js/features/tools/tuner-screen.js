/** L'accordeur, sur son écran ou dans sa petite fenêtre : aiguille, note, cordes, réglages. */
import { showScreen } from "../../bridges/common.js";
import { addOptions, setCssVariables } from "../../shared/dom.js";
import { readSetting, writeSetting } from "../../shared/storage.js";
import { comparePitch, describeNote } from "./pitch.js";
import { createStrobe, isInTune } from "./strobe.js";
import { render } from "./templates.js";
import { isTunerRunning, startTuner, stopTuner, watchTuner } from "./tuner.js";
import { CHROMATIC, DEFAULT_REFERENCE, REFERENCES, TUNINGS } from "./tunings.js";

const NEEDLE_MAX_CENTS = 50;
const DEGREES_PER_CENT = 1.1;
const NEEDLE_CLASSES = ["tuner-in-tune", "tuner-close", "tuner-far"];

const saved = readSetting("tc_tun", {});
const settings = {
  reference: saved.ref || DEFAULT_REFERENCE,
  tuning: saved.ins || CHROMATIC,
  isStrobe: Boolean(saved.st),
};
const saveSettings = () =>
  writeSetting("tc_tun", { ref: settings.reference, ins: settings.tuning, st: settings.isStrobe });
const getTuning = () => TUNINGS[settings.tuning] || TUNINGS[CHROMATIC];

export function showTunerScreen() {
  const { content, refs } = createTuner(showTunerScreen);
  refs.explanation.append(
    render(getTuning().explanation || (settings.isStrobe ? "explain-strobe" : "explain-default"))
      .content,
  );
  showScreen(content);
  startTuner();
}

/** `redraw` : appelée quand on choisit un autre accordage. Rend `{ content, refs }`. */
export function createTuner(redraw) {
  const { content, refs } = render("tuner");
  const stringElements = getTuning().strings.map(createString);
  if (stringElements.length) refs.strings.append(...stringElements);
  else refs.strings.remove();
  mountSettings(refs, redraw);
  mountDisplayChoice(refs, redraw);
  const strobe = settings.isStrobe && mountStrobe(refs);
  refs.toggle.addEventListener("click", () => {
    if (isTunerRunning()) stopTuner();
    else startTuner();
  });

  watchTuner({
    onNote(frequency) {
      const pitch = drawNote(refs, stringElements, frequency);
      if (strobe) strobe.aim(pitch?.targetFrequency || 0);
    },
    onSamples: strobe?.read,
    onLevel: (volume) => drawLevel(refs.level, volume),
    onStatus(message) {
      refs.status.textContent = message;
    },
    onStateChange() {
      drawToggle(refs.toggle);
      if (strobe && !isTunerRunning()) strobe.aim(0);
    },
  });
  return { content, refs };
}

function drawToggle(button) {
  const isRunning = isTunerRunning();
  button.textContent = isRunning ? "⏸ Pause" : "🎙 Reprendre";
  button.classList.toggle("p", !isRunning);
}

function drawLevel(bar, volume) {
  setCssVariables(bar, { "--level": `${Math.min(100, Math.sqrt(volume) * 260)}%` });
}

function createString({ midi, cents }) {
  const { refs } = render("tuner-string");
  const { letter, octave } = describeNote(midi);
  refs.letter.textContent = letter;
  refs.octave.textContent = octave;
  refs.cents.textContent = formatStringCents(cents);
  return refs.string;
}

function formatStringCents(cents) {
  if (Math.abs(cents) < 0.05) return "±0";
  return `${cents > 0 ? "+" : "−"}${Math.abs(cents).toFixed(1).replace(".", ",")} c`;
}

/** Affiche la note entendue et la rend ; `frequency` vaut 0 quand il n'y en a pas. */
function drawNote(refs, stringElements, frequency) {
  const pitch = frequency && comparePitch(frequency, settings.reference, getTuning().strings);
  refs.silence.hidden = Boolean(pitch);
  refs.note.hidden = !pitch;
  refs.needle.classList.remove(...NEEDLE_CLASSES);
  stringElements.forEach((element, index) =>
    element.classList.toggle("on", Boolean(pitch) && index === pitch.stringIndex),
  );
  if (!pitch) {
    refs.advice.textContent = "";
    refs.frequency.textContent = "";
    setCssVariables(refs.needle, { "--angle": "0deg" });
    return null;
  }

  refs.name.textContent = pitch.name;
  refs.letter.textContent = pitch.letter;
  refs.octave.textContent = pitch.octave;
  const target = pitch.targetFrequency.toFixed(2);
  refs.frequency.textContent = [
    `${frequency.toFixed(1)} Hz · cible ${target} Hz`,
    pitch.isHarmonic && "harmonique",
  ]
    .filter(Boolean)
    .join(" · ");
  refs.needle.classList.add(getNeedleClass(pitch));
  const angle = clampCents(pitch.cents) * DEGREES_PER_CENT;
  setCssVariables(refs.needle, { "--angle": `${angle}deg` });
  // Le stroboscope donne un écart plus fin, quelques instants plus tard.
  if (!settings.isStrobe) {
    refs.note.classList.toggle("tuner-in-tune", pitch.isInTune);
    refs.advice.textContent = describeGap(pitch);
  }
  return pitch;
}

/** Les bandes prennent la place de l'aiguille. */
function mountStrobe({ gauge, display, note, advice }) {
  gauge.remove();
  return createStrobe(display, (cents) => {
    if (cents === null) return;
    note.classList.toggle("tuner-in-tune", isInTune(cents));
    advice.textContent = describeGap({ cents, isInTune: isInTune(cents) }, 1);
  });
}

function mountDisplayChoice({ showNeedle, showStrobe }, redraw) {
  const choices = [
    [showNeedle, false],
    [showStrobe, true],
  ];
  for (const [button, isStrobe] of choices) {
    button.classList.toggle("on", settings.isStrobe === isStrobe);
    button.setAttribute("aria-pressed", settings.isStrobe === isStrobe);
    button.addEventListener("click", () => {
      if (settings.isStrobe === isStrobe) return;
      settings.isStrobe = isStrobe;
      saveSettings();
      redraw();
    });
  }
}

const clampCents = (cents) => Math.max(-NEEDLE_MAX_CENTS, Math.min(NEEDLE_MAX_CENTS, cents));

function describeGap({ cents, isInTune: isRight }, decimals = 0) {
  const number = cents.toFixed(decimals).replace(".", ",");
  const gap = `${cents > 0 ? "+" : ""}${number} cents`;
  if (isRight) return `${gap} ✓ juste`;
  return cents < 0 ? `${gap} · trop bas, monte` : `${gap} · trop haut, descends`;
}

function getNeedleClass({ isInTune, isClose }) {
  if (isInTune) return "tuner-in-tune";
  return isClose ? "tuner-close" : "tuner-far";
}

function mountSettings({ tuning, reference }, redraw) {
  const groups = new Map();
  for (const [id, { name, group }] of Object.entries(TUNINGS)) {
    if (!groups.has(group)) groups.set(group, createGroup(group));
    groups.get(group).append(new Option(name, id));
  }
  tuning.append(...groups.values());
  tuning.value = settings.tuning;
  tuning.addEventListener("change", () => {
    settings.tuning = tuning.value;
    saveSettings();
    stopTuner();
    redraw();
  });

  addOptions(
    reference,
    REFERENCES.map((value) => ({ value, label: value })),
  );
  reference.value = settings.reference;
  reference.addEventListener("change", () => {
    settings.reference = Number(reference.value);
    saveSettings();
  });
}

function createGroup(label) {
  const group = document.createElement("optgroup");
  group.label = label;
  return group;
}
