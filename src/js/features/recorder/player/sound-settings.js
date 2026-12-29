/** Réglages du son : vitesse, hauteur, volume. */
import { readSettingText, writeSettingText } from "../../../shared/storage.js";
import { getPitch, NORMAL_SETTINGS } from "./state.js";
import { render } from "./templates.js";

const SPEED_CHOICES = [50, 60, 70, 80, 90, 100];
/** Ralenti de meilleure qualité, choisi une fois pour tous les lecteurs de cet appareil. */
const FINE_KEY = "tc_dpfine";
const isFine = () => readSettingText(FINE_KEY) === "1";
const HIGHEST_SEMITONES = 12;
/** Un enregistrement faible est amplifié d'office, jusqu'à dix fois. */
const TARGET_LOUDNESS = 0.85;
const MAX_BASE_GAIN = 10;

export const getBaseGain = (loudness) =>
  Math.max(1, Math.min(MAX_BASE_GAIN, TARGET_LOUDNESS / loudness));

/** Forme d'onde d'un son amplifié : les passages forts occupent toute la hauteur. */
export const getDisplayGain = (baseGain) => (baseGain > 1 ? baseGain / TARGET_LOUDNESS : 1);

export function applySettings({ sound, baseGain, state: { settings } }) {
  if (!sound) return;
  sound.setFine(isFine());
  sound.setSpeed(settings.speed, getPitch(settings));
  sound.setVolume(settings.volume * baseGain);
}

export function mountSoundSettings(player) {
  const { refs } = player;
  const { settings } = player.state;
  const change = (changes) => {
    Object.assign(settings, changes);
    applySettings(player);
    showSettings(refs, settings);
  };
  const changeSemitones = (step) => {
    const semitones = settings.semitones + step;
    change({ semitones: Math.max(-HIGHEST_SEMITONES, Math.min(HIGHEST_SEMITONES, semitones)) });
  };
  for (const percent of SPEED_CHOICES) {
    const { choice } = render("speed-choice").refs;
    choice.textContent = `${percent} %`;
    choice.value = percent;
    choice.addEventListener("click", () => change({ speed: percent / 100 }));
    refs.speedChoices.append(choice);
  }
  refs.speed.addEventListener("input", () => change({ speed: Number(refs.speed.value) / 100 }));
  refs.lower.addEventListener("click", () => changeSemitones(-1));
  refs.higher.addEventListener("click", () => changeSemitones(1));
  refs.cents.addEventListener("input", () => change({ cents: Number(refs.cents.value) }));
  refs.volume.addEventListener("input", () => change({ volume: Number(refs.volume.value) / 100 }));
  refs.fine.addEventListener("click", () => {
    writeSettingText(FINE_KEY, isFine() ? "0" : "1");
    change({});
  });
  refs.reset.addEventListener("click", () => change(NORMAL_SETTINGS));
  showSettings(refs, settings);
}

const withSign = (value) => (value > 0 ? `+${value}` : String(value));

function showSettings(refs, settings) {
  const { semitones, cents } = settings;
  const speed = Math.round(settings.speed * 100);
  const volume = Math.round(settings.volume * 100);
  refs.speed.value = speed;
  refs.speedLabel.textContent = `${speed} %`;
  for (const choice of refs.speedChoices.children) {
    choice.classList.toggle("on", Number(choice.value) === speed);
  }
  refs.fine.setAttribute("aria-pressed", String(isFine()));
  refs.fine.classList.toggle("on", isFine());
  refs.semitones.textContent = withSign(semitones);
  refs.cents.value = cents;
  refs.centsLabel.textContent = `${withSign(cents)} ct`;
  refs.volume.value = volume;
  refs.volumeLabel.textContent = `${volume} %`;
}
