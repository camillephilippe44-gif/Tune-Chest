/** Lit un texte ABC, avec un ou plusieurs morceaux, et en tire les fiches du catalogue. */
import { createTuneId } from "./tune-id.js";
import { countPartsAndBars } from "./measure-tune.js";
import { cleanTitle } from "./titles.js";

const NORBECK = "Henrik Norbeck";
const MAX_COMPOSER_LENGTH = 80;
const UNKNOWN_COMPOSER = /^(trad|anon|unknown|inconnu|\?|-|n\/a)/i;
const MODES = ["dor", "mix", "lyd", "phr", "loc"];
/** Rythme supposé d'après la mesure, quand le champ R: manque. */
const RHYTHMS_BY_METER = {
  "6/8": "jig",
  "9/8": "slip jig",
  "12/8": "slide",
  "2/4": "polka",
  "3/4": "waltz",
  "C|": "reel",
  "2/2": "reel",
};
const SINGLE_REEL_BARS = 16;

/** `readGrid(abc)` rend la grille d'accords écrite dans la partition, ou rien. */
export function readTunes(text, readGrid) {
  const collection = /Norbeck/i.test(text.slice(0, 3000)) ? NORBECK : "";
  let abc = text.replace(/\r/g, "").trim();
  if (!/^X:/m.test(abc) && /^K:/m.test(abc)) abc = `X:1\n${abc}`;
  return abc
    .split(/^(?=X:)/m)
    .map((part) => part.trim())
    .filter((part) => part.startsWith("X:") && /^K:/m.test(part))
    .map((part) => readTune(part, collection, readGrid));
}

function readTune(abc, collection, readGrid) {
  const size = countPartsAndBars(abc);
  const composer = readComposer(abc);
  const grid = readGrid(abc);
  const key = normalizeKey(readField(abc, "K"));
  return {
    id: createTuneId(),
    title: cleanTitle(readField(abc, "T")) || "Sans titre",
    rhythm: readRhythm(abc, size.bars),
    key,
    abc,
    src: readSource(abc, collection),
    ...(composer && { comp: composer }),
    ...size,
    ...readPartKeys(abc, key, size.parts),
    ...(grid && { grid }),
  };
}

function readField(abc, letter) {
  const match = abc.match(new RegExp(`^${letter}:\\s*(.*)$`, "m"));
  return match ? match[1].trim() : "";
}

function readRhythm(abc, bars) {
  const written = readField(abc, "R")
    .toLowerCase()
    .replace(/^double jig$/, "jig")
    .replace(/^(slow )?airs?$/, "slow air")
    .replace(/^march(e|es)$/, "march")
    .replace(/^(mazurka|polska)s$/, "$1");
  const meter = readField(abc, "M").replace(/\s/g, "");
  const rhythm = written || RHYTHMS_BY_METER[meter] || "?";
  return rhythm === "reel" && bars === SINGLE_REEL_BARS ? "single reel" : rhythm;
}

/** « E dorian », « Edor » → « E dor » ; « ? » si la tonalité est illisible. */
export function normalizeKey(key) {
  const match = (key || "").trim().match(/^([A-G][#b]?)\s*(\w*)/i);
  if (!match) return "?";
  const [, tonic, writtenMode] = match;
  const mode = writtenMode.toLowerCase();
  const isMinor = mode === "m" || /^(min|aeo)/.test(mode);
  const name = MODES.find((known) => mode.startsWith(known)) || (isMinor ? "min" : "maj");
  return `${tonic[0].toUpperCase()}${tonic.slice(1)} ${name}`;
}

/** Tonalités des parties, notées « %keys: Bb maj / F maj » : `{ pk, parts }`, ou rien. */
export function readPartKeys(abc, mainKey, parts = 0) {
  const match = /^%keys:[ \t]*(.+)$/m.exec(abc);
  if (!match) return {};
  const keys = match[1].split("/").map(normalizeKey);
  const partKeys = keys.map((key, part) => (part && key !== mainKey && key !== "?" ? key : ""));
  if (!partKeys.some(Boolean)) return {};
  return { pk: partKeys, parts: Math.max(parts, keys.length) };
}

/** Compositeur écrit dans la ligne C: ; vide pour un air traditionnel. */
export function readComposer(abc) {
  const match = String(abc || "").match(/^C:[ \t]*(.+)$/m);
  const composer = match ? match[1].trim() : "";
  return UNKNOWN_COMPOSER.test(composer) ? "" : composer.slice(0, MAX_COMPOSER_LENGTH);
}

/** Recueil d'où vient une partition, s'il y est écrit. */
export function readSource(abc, collection = "") {
  const match = abc.match(/Tunepal source:\s*(.*)$/m);
  const source = match ? match[1].trim() : "";
  return source && source !== "All" ? source : collection;
}
