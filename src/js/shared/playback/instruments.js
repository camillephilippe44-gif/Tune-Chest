/**
 * Sons de la lecture, fabriqués par l'appli : aucun fichier à télécharger.
 *
 * - `harmonics` : force de chaque harmonique, à partir de la fondamentale ;
 * - `attack`, `release` : durées en secondes ; `peak` : volume ;
 * - `decay(hauteur)` : corde pincée ou frappée, qui s'éteint ; sinon le son est tenu ;
 * - `overshoot`, `scoop` : attaque plus forte, et prise un peu en dessous de la note (cuivres) ;
 * - `formant` : `[fréquence, largeur, gain]` de la bosse du timbre ; `lowpass` : coupe les aigus.
 */
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export const DEFAULT_INSTRUMENT = "piano";

export const INSTRUMENTS = {
  piano: {
    name: "Piano",
    harmonics: [0, 1, 0.5, 0.28, 0.14, 0.07, 0.04, 0.02],
    attack: 0.004,
    peak: 0.2,
    decay: (pitch) => clamp(0.9 - (pitch - 40) * 0.012, 0.18, 0.9),
  },
  violin: {
    name: "Violon",
    harmonics: [0, 1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.13, 0.1, 0.08],
    attack: 0.05,
    peak: 0.13,
    release: 0.09,
    vibrato: 14,
  },
  banjo: {
    name: "Banjo",
    harmonics: [0, 0.55, 1, 0.95, 0.8, 0.65, 0.5, 0.38, 0.27, 0.18, 0.1, 0.06],
    attack: 0.001,
    peak: 0.1,
    decay: (pitch) => clamp(0.28 - (pitch - 40) * 0.003, 0.09, 0.2),
    formant: [2100, 2.2, 10],
    lowpass: 6500,
  },
  guitar: {
    name: "Guitare",
    harmonics: [0, 1, 0.5, 0.25, 0.13, 0.06, 0.03],
    attack: 0.003,
    peak: 0.22,
    decay: (pitch) => clamp(0.95 - (pitch - 40) * 0.01, 0.3, 0.8),
    lowpass: 2300,
  },
  flute: {
    name: "Flûte",
    harmonics: [0, 1, 0.12, 0.04, 0.02],
    attack: 0.07,
    peak: 0.24,
    release: 0.08,
    vibrato: 9,
  },
  trumpet: {
    name: "Trompette",
    harmonics: [0, 0.8, 1, 0.95, 0.9, 0.8, 0.65, 0.5, 0.4, 0.3, 0.22, 0.15, 0.1],
    attack: 0.03,
    peak: 0.075,
    release: 0.05,
    overshoot: 1.45,
    scoop: 40,
    formant: [1500, 1.4, 10],
    lowpass: 6000,
  },
  trombone: {
    name: "Trombone",
    harmonics: [0, 1, 0.95, 0.75, 0.6, 0.45, 0.32, 0.22, 0.15, 0.1],
    attack: 0.06,
    peak: 0.09,
    release: 0.07,
    overshoot: 1.3,
    scoop: 30,
    transposition: -12,
    formant: [750, 1.2, 9],
    lowpass: 3800,
  },
  bodhran: {
    name: "Bodhrán",
    harmonics: [0, 1, 0.45, 0.3, 0.12, 0.06, 0.03],
    attack: 0.002,
    peak: 0.32,
    /** Toujours la même note, qui descend juste après la frappe ; `noise` : bruit de la peau. */
    fixedPitch: 43,
    pitchDrop: 500,
    noise: 0.22,
    decay: () => 0.1,
    formant: [180, 1.5, 6],
    lowpass: 1800,
  },
};
