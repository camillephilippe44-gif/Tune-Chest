/**
 * Réglages du Live, gardés sur l'appareil (`tc_live`) : `sl` taille de la setlist, `ts` taille des
 * titres, `dk` fond noir, `mf` police, `nm` noms des titres, `al` alterné, `tp` ce que fait toucher
 * un titre, `as` défilement automatique, `to` et `ca` : tonalités et capos sur la setlist.
 */
import { readSetting, writeSetting } from "../../../shared/storage.js";

const STORAGE_KEY = "tc_live";
const SIZE = { smallest: 12, largest: 80 };
/** Toucher un titre : revenir à la setlist, avancer d'une demi-page ou d'une page. */
export const TOUCH = { setlist: "s", halfPage: "h", page: "p" };

/** Défilement automatique selon la durée du titre. */
export const BY_DURATION = 4;

const USUAL = {
  sl: 24,
  ts: 22,
  dk: 1,
  mf: 0,
  nm: "",
  al: 0,
  tp: TOUCH.setlist,
  as: 0,
  to: 0,
  ca: 0,
};
const saved = { ...USUAL, ...readSetting(STORAGE_KEY, {}) };

export const liveSettings = {
  setlistSize: saved.sl,
  textSize: saved.ts,
  isDark: Boolean(saved.dk),
  isFixedWidth: Boolean(saved.mf),
  /** Comme la setlist en plein écran : tout, « first » ou « line » (live-names.js). */
  names: saved.nm,
  isAlternating: Boolean(saved.al),
  touch: saved.tp,
  /** 0 : arrêté ; la vitesse, de 1 à 3 ; ou `BY_DURATION`. */
  scrollSpeed: saved.as,
  showsKeys: Boolean(saved.to),
  showsCapos: Boolean(saved.ca),
};

const limitSize = (size) => Math.max(SIZE.smallest, Math.min(SIZE.largest, size));

export function changeLiveSettings(changes) {
  Object.assign(liveSettings, changes);
  liveSettings.textSize = limitSize(liveSettings.textSize);
  liveSettings.setlistSize = limitSize(liveSettings.setlistSize);
  writeSetting(STORAGE_KEY, {
    sl: liveSettings.setlistSize,
    ts: liveSettings.textSize,
    dk: Number(liveSettings.isDark),
    mf: Number(liveSettings.isFixedWidth),
    nm: liveSettings.names,
    al: Number(liveSettings.isAlternating),
    tp: liveSettings.touch,
    as: liveSettings.scrollSpeed,
    to: Number(liveSettings.showsKeys),
    ca: Number(liveSettings.showsCapos),
  });
}
