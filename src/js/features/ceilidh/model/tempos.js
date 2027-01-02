/**
 * Tempo d'une figure, en temps par minute : celui que l'on a choisi (`v`), sinon celui de la danse,
 * sinon celui de son rythme. Calcul pur, testé par tests/unit/ceilidh-tempos.test.mjs.
 */
import { clampTempo, getFamily } from "../../../core/rhythm-tempos.js";

/** Pour faire danser : un peu plus vif qu'en session. */
const DANCED = { reel: 118, jig: 136, slide: 152, polka: 152, hornpipe: 104, fling: 99 };

/** Danses jouées à un autre tempo que leur rythme. */
const DANCES = [
  { name: /clare lancers/i, rhythm: "reel", tempo: 120 },
  { name: /two hands? reel/i, rhythm: "reel", tempo: 116 },
  { name: /walls of limerick/i, rhythm: "reel", tempo: 116 },
  { name: /hurry the jug/i, rhythm: "jig", tempo: 143 },
  { name: /back to back/i, rhythm: "hornpipe", tempo: 100 },
  { name: /battle of affane/i, rhythm: "hornpipe", tempo: 100 },
];

export function getUsualTempo({ r: rhythm }, setName = "") {
  const dance = DANCES.find((one) => one.rhythm === rhythm && one.name.test(setName));
  return dance?.tempo || DANCED[rhythm] || getFamily(rhythm).tempo;
}

export const getTempo = (figure, setName) => figure.v || getUsualTempo(figure, setName);

/** Revenir au tempo habituel efface le choix : il suivra la danse si le rythme change. */
export function setTempo(figure, setName, tempo) {
  const wanted = Number(tempo) ? clampTempo(tempo) : 0;
  if (wanted && wanted !== getUsualTempo(figure, setName)) figure.v = wanted;
  else delete figure.v;
}
