/** Réglages d'affichage des grilles, gardés sur l'appareil. */
import { readSettingText, writeSettingText } from "../../shared/storage.js";
import { FULL } from "./model/chord-name.js";

const MIN_TEXT_SIZE = 12;
const MAX_TEXT_SIZE = 44;
const DEFAULT_TEXT_SIZE = 20;
const DEFAULT_WIDENING = 1;
const MAX_WIDENING = 3;

export const CLOCKWISE = "cw";
export const COUNTERCLOCKWISE = "ccw";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const readWidening = () => {
  const text = readSettingText("tc_gwid");
  return text === null ? DEFAULT_WIDENING : clamp(Number(text) || 0, 0, MAX_WIDENING);
};

export const settings = {
  /** Mesures coupées en diagonale, « à la française ». */
  isDiagonal: readSettingText("tc_galt") === "1",
  /** Sens de lecture des accords autour des diagonales. */
  direction: readSettingText("tc_gdir") === COUNTERCLOCKWISE ? COUNTERCLOCKWISE : CLOCKWISE,
  /** Élargit les mesures qui ont plusieurs accords : 0 = toutes égales, 3 = très adaptées. */
  widening: readWidening(),
  /** Accords simplifiés, normaux ou complets (model/chord-name.js). */
  chordLevel: readSettingText("tc_chlv") || FULL,
  textSize: Number(readSettingText("tc_gz")) || DEFAULT_TEXT_SIZE,
};

export function setDiagonal(isDiagonal) {
  settings.isDiagonal = Boolean(isDiagonal);
  writeSettingText("tc_galt", settings.isDiagonal ? "1" : "0");
}

/** Façon d'afficher les mesures : classique, ou en diagonales. */
export const PLAIN = "plain";
export const DIAGONAL = "diagonal";
export const getBarStyle = () => (settings.isDiagonal ? DIAGONAL : PLAIN);
export const setBarStyle = (style) => setDiagonal(style === DIAGONAL);

/** Le sens se choisit d'avance, même quand les mesures sont classiques. */
export const getDirection = () => settings.direction;
export function setDirection(direction) {
  settings.direction = direction === COUNTERCLOCKWISE ? COUNTERCLOCKWISE : CLOCKWISE;
  writeSettingText("tc_gdir", settings.direction);
}

/** Bouton qui passe de classique à diagonales : `{ icon, title }`, avec le sens choisi. */
export const describeDiagonals = () =>
  settings.direction === COUNTERCLOCKWISE
    ? { icon: "⧄↺", title: "Diagonales (sens anti-horaire), ou cases classiques" }
    : { icon: "⧄↻", title: "Diagonales (sens horaire), ou cases classiques" };

export function setWidening(widening) {
  settings.widening = clamp(widening, 0, MAX_WIDENING);
  writeSettingText("tc_gwid", String(settings.widening));
}

export function setChordLevel(level) {
  settings.chordLevel = level;
  writeSettingText("tc_chlv", level);
}

export function changeTextSize(change) {
  settings.textSize = clamp(settings.textSize + change, MIN_TEXT_SIZE, MAX_TEXT_SIZE);
  writeSettingText("tc_gz", String(settings.textSize));
}
