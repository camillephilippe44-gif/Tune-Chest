/**
 * Réglages de « Réviser », gardés sur l'appareil (`tc_prat`) : `fs` taille du texte, `bg` grosses
 * notes, `last` dernière révision (open.js).
 */
import { readSetting, writeSetting } from "../../shared/storage.js";

const STORAGE_KEY = "tc_prat";
const SIZE = { smallest: 12, largest: 40, step: 2 };
const settings = { fs: 18, bg: 0, last: null, ...readSetting(STORAGE_KEY, {}) };

const change = (changes) => writeSetting(STORAGE_KEY, Object.assign(settings, changes));

export const getTextSize = () => settings.fs;
export function changeTextSize(steps) {
  const size = settings.fs + steps * SIZE.step;
  change({ fs: Math.max(SIZE.smallest, Math.min(SIZE.largest, size)) });
}

export const hasLargeNotes = () => Boolean(settings.bg);
export const toggleLargeNotes = () => change({ bg: settings.bg ? 0 : 1 });

export const getLast = () => settings.last;
export const setLast = (last) => change({ last });
