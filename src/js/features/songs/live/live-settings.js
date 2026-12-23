/** Réglages du Live, gardés sur l'appareil (`tc_live`) : `fs` taille, `dk` fond noir, `mf` police. */
import { readSetting, writeSetting } from "../../../shared/storage.js";

const STORAGE_KEY = "tc_live";
const SIZE = { smallest: 12, largest: 60 };
const {
  fs: textSize,
  dk: dark,
  mf: fixedWidth,
} = {
  fs: 22,
  dk: 1,
  mf: 0,
  ...readSetting(STORAGE_KEY, {}),
};

export const liveSettings = {
  textSize,
  isDark: Boolean(dark),
  isFixedWidth: Boolean(fixedWidth),
};

export function changeLiveSettings(changes) {
  Object.assign(liveSettings, changes);
  const { smallest, largest } = SIZE;
  liveSettings.textSize = Math.max(smallest, Math.min(largest, liveSettings.textSize));
  writeSetting(STORAGE_KEY, {
    fs: liveSettings.textSize,
    dk: Number(liveSettings.isDark),
    mf: Number(liveSettings.isFixedWidth),
  });
}
