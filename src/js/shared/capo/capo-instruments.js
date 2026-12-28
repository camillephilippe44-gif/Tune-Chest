/**
 * Instruments qui se jouent avec un capo, d'après un texte libre comme « violon, chant ». Calcul
 * pur, testé par tests/unit/capo-instruments.test.mjs.
 */
import { getInstrumentName } from "../instruments/instruments.js";

/** Cordes pincées à manche. */
const WITH_CAPO = [
  /\b(guitar|gt|mandol|banjo|bouzouki|buzuki|cittern|cistre|uk[ue]lele)/,
  /\b(dobro|luth|lute|oud|charango|cavaquinho)/,
];
const WITHOUT_CAPO = [
  // Archets
  /\b(violon|violin|fiddle|viol[ae]|alto|cello|contrebasse|double bass|nyckelharpa|vielle)/,
  // Vents et anches
  /\b(flut|fife|fifre|whistle|ocarina|recorder|pipe|uil+ean|cornemuse|biniou|bombarde|veuze)/,
  /\b(clarinet|sax|hautbois|oboe|trompette|trumpet|trombone|tuba|harmonica)/,
  /\b(accord[ei]on|concertina|melodeon|bandoneon|harmonium)/,
  // Claviers et harpes
  /\b(piano|clavier|keyboard|synth|orgue|organ|harpe?|tympanon|dulcimer)/,
  // Percussions, voix et danse
  /\b(bodhran|percu|batterie|drum|cajon|bones|cuiller|spoons|guimbarde)/,
  /\b(chant|voix|voice|vocal|sing|danse|dance)/,
];
const SEPARATORS = /[,;/+&\n]|\s-\s|\set\s|\sand\s/;

/** Sans instrument écrit, ou avec un instrument inconnu, le capo reste proposé. */
export function usesCapo(text) {
  const instruments = String(text || "")
    .split(SEPARATORS)
    .map((name) => removeAccents(getInstrumentName(name.trim())))
    .filter(Boolean);
  return !instruments.length || instruments.some(canTakeCapo);
}

const isIn = (list, name) => list.some((names) => names.test(name));
const canTakeCapo = (name) => isIn(WITH_CAPO, name) || !isIn(WITHOUT_CAPO, name);

const removeAccents = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
