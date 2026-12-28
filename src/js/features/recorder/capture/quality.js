/** Qualité des enregistrements : trois choix, dans Réglages. */
import { readSettingText, writeSettingText } from "../../../shared/storage.js";

const KEY = "tc_rq";
const CONVERTED_KEY = "tc_rq2";
const MEDIUM = "m";
/** `bitRate` : débit du MP3, en milliers de bits par seconde. */
const QUALITIES = {
  s: { sampleRate: 22050, bitRate: 64 },
  m: { sampleRate: 44100, bitRate: 128 },
  h: { sampleRate: 44100, bitRate: 256 },
};
/** Débits que le MP3 garde avec toute sa finesse. */
const FULL_RATES = [44100, 48000];

/** Garde le débit du micro quand il convient : moins de calcul, et un son intact. */
export const chooseSampleRate = (wanted, microphoneRate) =>
  FULL_RATES.includes(wanted) && FULL_RATES.includes(microphoneRate) ? microphoneRate : wanted;

/** Avant la 5.4, il y avait cinq qualités : chacune devient la plus proche. */
const FORMER_QUALITIES = { s: "s", m: "s", h: "m", hd: "h", uhd: "h" };

/** À appeler une fois au démarrage. */
export function convertFormerQuality() {
  if (readSettingText(CONVERTED_KEY)) return;
  const former = readSettingText(KEY);
  if (former) writeSettingText(KEY, FORMER_QUALITIES[former] || MEDIUM);
  writeSettingText(CONVERTED_KEY, "1");
}

/** `s`, `m` ou `h`. */
export function getQualityName() {
  const name = readSettingText(KEY);
  return QUALITIES[name] ? name : MEDIUM;
}
export const setQualityName = (name) => writeSettingText(KEY, name);
export const getQuality = () => QUALITIES[getQualityName()];
