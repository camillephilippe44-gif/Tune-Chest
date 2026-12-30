/**
 * Qualité des vidéos, au choix dans les réglages de Teach. On demande une taille d'image ; chaque
 * téléphone donne ce qu'il sait faire de plus proche, et le poids suit l'image vraiment obtenue.
 */
import { readSetting, writeSetting } from "../../shared/storage.js";

const STORAGE_KEY = "tc_vidq";
export const BEST = "l";
const NORMAL = "m";
const QUALITIES = {
  [BEST]: { width: 1920, height: 1080 },
  [NORMAL]: { width: 1280, height: 720 },
  s: { width: 640, height: 480 },
};
/** Débit pour une image de cette hauteur, ou plus petite. */
const BIT_RATES = [
  { height: 480, rate: 1_000_000 },
  { height: 720, rate: 2_500_000 },
  { height: Infinity, rate: 5_500_000 },
];
export const AUDIO_BIT_RATE = 128_000;

/** `q` : qualité choisie ; `max` : hauteur la plus grande que sait faire la caméra, si connue. */
const settings = readSetting(STORAGE_KEY, {});
function change(changes) {
  Object.assign(settings, changes);
  writeSetting(STORAGE_KEY, settings);
}

export const getVideoQuality = () => (QUALITIES[settings.q] ? settings.q : NORMAL);
export const setVideoQuality = (name) => change({ q: name });
export const getWantedSize = () => QUALITIES[getVideoQuality()];

/** Faux si cette caméra ne fait pas mieux que la qualité moyenne : inutile de la proposer. */
export const isBestUseful = () => !settings.max || settings.max > QUALITIES[NORMAL].height;

/** Tenu droit, le téléphone donne une image plus haute que large : le petit côté compte. */
const getSmallSide = ({ width, height }) => Math.min(width || height, height || width);

export function rememberCamera(track) {
  const { width, height } = track.getCapabilities?.() || {};
  const max = getSmallSide({ width: width?.max, height: height?.max });
  if (max > (settings.max || 0)) change({ max });
}

export function getBitRate(size) {
  const smallSide = getSmallSide(size) || getWantedSize().height;
  return BIT_RATES.find(({ height }) => smallSide <= height).rate;
}
/** « 720p · ≈ 20 Mo/min » : ce que la caméra donne vraiment. */
export function describeSize(size) {
  const smallSide = getSmallSide(size) || getWantedSize().height;
  const megabytes = Math.round(((getBitRate(size) + AUDIO_BIT_RATE) * 60) / 8 / 1_000_000);
  return `${smallSide}p · ≈ ${megabytes} Mo/min`;
}
