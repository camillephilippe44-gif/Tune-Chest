/** Écran du métronome. */
import { showScreen } from "../../bridges/common.js";
import { addOptions } from "../../shared/dom.js";
import {
  isMetronomeRunning,
  previewClick,
  startMetronome,
  stopMetronome,
  updateVolume,
  watchMetronome,
} from "./metronome.js";
import {
  getTimbre,
  getVolume,
  saveSettings,
  saveTimbre,
  saveVolume,
  setSignature,
  setTempo,
  settings,
} from "./metronome-settings.js";
import { render } from "./templates.js";
import {
  addTap,
  faster,
  getBeatName,
  getTappedTempo,
  nextAccent,
  PRESETS,
  slower,
  TAPS_NEEDED,
  TIME_SIGNATURES,
} from "./tempo.js";

const ACCENT_CLASSES = ["metronome-muted", "metronome-normal", "metronome-strong"];

export function showMetronomeScreen() {
  const { content, refs } = render("metronome");
  mountTempo(refs);
  mountStart(refs, mountBeats(refs));
  mountSound(refs);
  addOptions(
    refs.signature,
    Object.keys(TIME_SIGNATURES).map((name) => ({ value: name, label: name })),
  );
  refs.signature.value = settings.signature;
  refs.unit.textContent = `${getBeatName(settings.signature)} / minute`;
  refs.signature.addEventListener("change", () => changeSignature(refs.signature.value));
  refs.presets.append(...PRESETS.map(createPreset));
  showScreen(content);
}

function createPreset({ name, signature, tempo }) {
  const { content, refs } = render("preset");
  refs.name.textContent = name;
  refs.details.textContent = `${signature} · ${tempo}`;
  refs.unit.textContent = getBeatName(signature);
  refs.button.addEventListener("click", () => {
    setTempo(tempo);
    changeSignature(signature);
  });
  return content;
}

/** Change de mesure sans arrêter le métronome s'il tournait. */
function changeSignature(signature) {
  const wasRunning = isMetronomeRunning();
  stopMetronome();
  setSignature(signature);
  showMetronomeScreen();
  if (wasRunning) startMetronome();
}

function mountTempo({ tempo, slider, slower: slowerButton, faster: fasterButton, tap }) {
  let taps = [];
  const change = (newTempo) => {
    setTempo(newTempo);
    draw();
  };
  function draw() {
    tempo.textContent = settings.tempo;
    slider.value = settings.tempo;
  }

  slowerButton.addEventListener("click", () => change(slower(settings.tempo)));
  fasterButton.addEventListener("click", () => change(faster(settings.tempo)));
  slider.addEventListener("input", () => change(Number(slider.value)));
  tap.addEventListener("click", () => {
    taps = addTap(taps, performance.now());
    const tapped = getTappedTempo(taps);
    if (tapped) change(tapped);
    const missing = Math.max(0, TAPS_NEEDED - taps.length);
    const progress = tapped ? "✓" : "●".repeat(taps.length) + "○".repeat(missing);
    tap.textContent = `👆 Tap ${progress}`;
  });
  draw();
}

/** Un bouton par temps. Rend la fonction qui allume un temps (`null` : aucun). */
function mountBeats({ beats, flash }) {
  const buttons = settings.accents.map((accent, index) => {
    const { refs } = render("beat");
    refs.beat.textContent = index + 1;
    refs.beat.classList.add(ACCENT_CLASSES[accent]);
    refs.beat.addEventListener("click", () => {
      const newAccent = nextAccent(settings.accents[index]);
      settings.accents[index] = newAccent;
      saveSettings();
      refs.beat.classList.remove(...ACCENT_CLASSES);
      refs.beat.classList.add(ACCENT_CLASSES[newAccent]);
    });
    return refs.beat;
  });
  beats.append(...buttons);

  return function showBeat(current) {
    buttons.forEach((button, index) => button.classList.toggle("hit", index === current));
    if (current === null) return;
    flash.classList.remove("go");
    void flash.offsetWidth; // relance l'animation
    flash.classList.add("go");
  };
}

function mountStart({ start }, showBeat) {
  const drawButton = () => {
    const isRunning = isMetronomeRunning();
    start.textContent = isRunning ? "■ Stop" : "▶ Démarrer";
    start.classList.toggle("p", !isRunning);
  };
  watchMetronome({
    onBeat: showBeat,
    onStateChange() {
      drawButton();
      if (!isMetronomeRunning()) showBeat(null);
    },
  });
  start.addEventListener("click", () => {
    if (isMetronomeRunning()) stopMetronome();
    else startMetronome();
  });
  drawButton();
}

function mountSound({ volume, volumeValue, timbre, timbreValue }) {
  const draw = () => {
    volumeValue.textContent = `${getVolume() * 2} %`;
    timbreValue.textContent = describeTimbre(getTimbre());
  };
  volume.value = getVolume();
  volume.addEventListener("input", () => {
    saveVolume(Number(volume.value));
    updateVolume();
    draw();
  });
  timbre.value = getTimbre();
  timbre.addEventListener("input", () => {
    saveTimbre(Number(timbre.value));
    draw();
  });
  timbre.addEventListener("change", previewClick);
  draw();
}

function describeTimbre(timbre) {
  if (timbre < 34) return "Doux";
  return timbre > 66 ? "Tranchant" : "Clic";
}
