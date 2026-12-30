/**
 * Réglages du Live, gardés sur l'appareil (`tc_live`) : `fs` taille, `dk` fond noir, `mf` police,
 * `nm` noms des titres, `hp` demi-page.
 */
import { readSetting, writeSetting } from "../../../shared/storage.js";

const STORAGE_KEY = "tc_live";
const SIZE = { smallest: 12, largest: 60 };
const {
  fs: textSize,
  dk: dark,
  mf: fixedWidth,
  nm: names,
  hp: halfPage,
} = {
  fs: 22,
  dk: 1,
  mf: 0,
  nm: "",
  hp: 1,
  ...readSetting(STORAGE_KEY, {}),
};

export const liveSettings = {
  textSize,
  isDark: Boolean(dark),
  isFixedWidth: Boolean(fixedWidth),
  /** Comme la setlist en plein écran : tout, « first » ou « line » (live-names.js). */
  names,
  turnsHalfPages: Boolean(halfPage),
};

export function changeLiveSettings(changes) {
  Object.assign(liveSettings, changes);
  const { smallest, largest } = SIZE;
  liveSettings.textSize = Math.max(smallest, Math.min(largest, liveSettings.textSize));
  writeSetting(STORAGE_KEY, {
    fs: liveSettings.textSize,
    dk: Number(liveSettings.isDark),
    mf: Number(liveSettings.isFixedWidth),
    nm: liveSettings.names,
    hp: Number(liveSettings.turnsHalfPages),
  });
}
