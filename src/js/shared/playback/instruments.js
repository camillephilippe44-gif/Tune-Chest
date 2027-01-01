/**
 * Instruments de la lecture. De vraies notes (samples.js), sauf pour le bodhrán ; sans réseau, ou
 * avant la fin du téléchargement, l'appli fabrique le son avec ces réglages :
 *
 * - `recording` : volume des vraies notes, pour que tous les instruments s'entendent pareil ;
 * - `hasOwnChords` : les accords aussi ont le son fabriqué, au lieu de la guitare ;
 * - `harmonics` : force de chaque harmonique, à partir de la fondamentale ;
 * - `attack`, `release` : durées en secondes ; `peak` : volume ;
 * - `decay(hauteur)` : corde pincée ou frappée, qui s'éteint ; sinon le son est tenu ;
 * - `overshoot`, `scoop` : attaque plus forte, et prise un peu en dessous de la note (cuivres) ;
 * - `formant` : `[fréquence, largeur, gain]` de la bosse du timbre ; `lowpass` : coupe les aigus.
 */
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export const DEFAULT_INSTRUMENT = "piano";
/** Les accords se jouent à la guitare, quel que soit l'instrument de la mélodie. */
export const CHORD_INSTRUMENT = "guitar";

export const INSTRUMENTS = {
  piano: {
    name: "Piano",
    recording: 0.74,
    harmonics: [0, 1, 0.5, 0.28, 0.14, 0.07, 0.04, 0.02],
    attack: 0.004,
    peak: 0.2,
    decay: (pitch) => clamp(0.9 - (pitch - 40) * 0.012, 0.18, 0.9),
  },
  formerPiano: {
    name: "Piano d’origine",
    hasOwnChords: true,
    harmonics: [0, 1, 0.5, 0.28, 0.14, 0.07, 0.04, 0.02],
    attack: 0.004,
    peak: 0.2,
    decay: (pitch) => clamp(0.9 - (pitch - 40) * 0.012, 0.18, 0.9),
  },
  violin: {
    name: "Violon",
    recording: 0.79,
    harmonics: [0, 1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.13, 0.1, 0.08],
    attack: 0.05,
    peak: 0.13,
    release: 0.09,
    vibrato: 14,
  },
  banjo: {
    name: "Banjo",
    recording: 0.64,
    harmonics: [0, 0.55, 1, 0.95, 0.8, 0.65, 0.5, 0.38, 0.27, 0.18, 0.1, 0.06],
    attack: 0.001,
    peak: 0.1,
    decay: (pitch) => clamp(0.28 - (pitch - 40) * 0.003, 0.09, 0.2),
    formant: [2100, 2.2, 10],
    lowpass: 6500,
  },
  guitar: {
    name: "Guitare",
    recording: 0.72,
    harmonics: [0, 1, 0.5, 0.25, 0.13, 0.06, 0.03],
    attack: 0.003,
    peak: 0.22,
    decay: (pitch) => clamp(0.95 - (pitch - 40) * 0.01, 0.3, 0.8),
    lowpass: 2300,
  },
  flute: {
    name: "Flûte",
    recording: 0.82,
    harmonics: [0, 1, 0.12, 0.04, 0.02],
    attack: 0.07,
    peak: 0.24,
    release: 0.08,
    vibrato: 9,
  },
  trumpet: {
    name: "Trompette",
    recording: 0.7,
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
    recording: 0.85,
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
  accordion: {
    name: "Accordéon",
    recording: 0.79,
    harmonics: [0, 1, 0.7, 0.55, 0.4, 0.3, 0.2, 0.14, 0.1],
    attack: 0.02,
    peak: 0.11,
    release: 0.05,
  },
  whistle: {
    name: "Tin whistle",
    recording: 0.75,
    harmonics: [0, 1, 0.18, 0.06, 0.02],
    attack: 0.02,
    peak: 0.15,
    release: 0.04,
    /** Il sonne une octave plus haut que ce qui est écrit. */
    transposition: 12,
  },
  bagpipe: {
    name: "Cornemuse",
    recording: 0.72,
    harmonics: [0, 0.7, 0.9, 1, 0.8, 0.6, 0.45, 0.3, 0.2, 0.12],
    attack: 0.01,
    peak: 0.09,
    release: 0.03,
    lowpass: 5000,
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
