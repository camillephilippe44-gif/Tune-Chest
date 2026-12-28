/**
 * Instruments d'un set, morceau par morceau. `item.ins` : une lettre par musicien, comme « M / G »,
 * « ? » si on ne sait pas. `set.ins`, d'où viennent les pastilles, en est le résumé : « G-M / G ».
 * `band.pla` : qui est le premier musicien, le deuxième… Calcul pur, testé par
 * tests/unit/tune-instruments.test.mjs.
 */
import { readInstruments } from "../../../shared/instruments/instruments.js";

const UNKNOWN = "?";
const SEPARATOR = " / ";

/** Un tableau par morceau : l'instrument de chaque musicien, vide si on ne sait pas. */
export function readTuneInstruments(set) {
  const written = set.it.map(({ ins }) => readCodes(ins));
  const hasChoices = set.it.some(({ ins }) => ins);
  const musicians = readInstruments(set.ins);
  // Une appli plus ancienne a pu changer le résumé seul : c'est alors lui qui compte.
  const isUpToDate = !set.ins || summarize(written) === writeSummary(musicians || []);
  if (hasChoices && isUpToDate) return written;
  const spread = (musicians || []).map((codes) => spreadCodes(codes, set.it.length));
  return set.it.map((_, index) => spread.map((codes) => codes[index]));
}

const readCodes = (text) =>
  text ? text.split(SEPARATOR).map((code) => (code === UNKNOWN ? "" : code)) : [];

/** Un seul instrument vaut pour tous les morceaux ; sinon le dernier va au dernier morceau. */
function spreadCodes(codes, count) {
  if (codes.length === 1) return Array(count).fill(codes[0]);
  if (codes.length > count) {
    return [...codes.slice(0, count - 1), codes.slice(count - 1).join("-")];
  }
  const missing = Array(count - codes.length).fill("");
  return [...codes.slice(0, -1), ...missing, codes[codes.length - 1]];
}

/** « G-M / G », ou un texte vide s'il manque un musicien avant un autre. */
function summarize(table) {
  const count = Math.max(0, ...table.map((codes) => codes.length));
  const musicians = Array.from({ length: count }, (_, position) =>
    table
      .flatMap((codes) => (codes[position] || "").split("-"))
      .filter(Boolean)
      .filter((code, index, all) => code !== all[index - 1]),
  );
  while (musicians.length && !musicians[musicians.length - 1].length) musicians.pop();
  return musicians.every((codes) => codes.length) ? writeSummary(musicians) : "";
}
const writeSummary = (musicians) => musicians.map((codes) => codes.join("-")).join(SEPARATOR);

export function writeTuneInstruments(set, table) {
  set.it.forEach((item, index) => {
    const codes = table[index] || [];
    if (codes.some(Boolean)) item.ins = codes.map((code) => code || UNKNOWN).join(SEPARATOR);
    else delete item.ins;
  });
  const summary = summarize(table);
  if (summary) set.ins = summary;
  else delete set.ins;
}

/** Le premier choix d'un musicien vaut pour tout le set ; les suivants, pour un seul morceau. */
export function chooseInstrument(set, { tune, position }, code) {
  const table = readTuneInstruments(set);
  const isFirst = !table.some((codes) => codes[position]);
  table.forEach((codes, index) => {
    if (!isFirst && index !== tune) return;
    while (codes.length < position) codes.push("");
    codes[position] = code;
  });
  writeTuneInstruments(set, table);
}

/**
 * Change la liste des morceaux avec `change()`, sans perdre leurs instruments. Un morceau ajouté
 * prend l'instrument de ceux qui jouent le même partout.
 */
export function changeSetTunes(set, change) {
  const table = readTuneInstruments(set);
  const known = new Map(set.it.map(({ id }, index) => [id, table[index]]));
  change();
  if (!table.flat().some(Boolean)) return;
  const usual = findUsual(table);
  writeTuneInstruments(
    set,
    set.it.map((item) => known.get(item.id) || readCodes(item.ins || usual)),
  );
}

function findUsual(table) {
  const count = Math.max(...table.map((codes) => codes.length));
  const codes = Array.from({ length: count }, (_, position) => {
    const played = new Set(table.map((row) => row[position] || ""));
    return played.size === 1 ? [...played][0] : "";
  });
  return codes.map((code) => code || UNKNOWN).join(SEPARATOR);
}

/** Une chanson : un instrument par musicien, `song.ins`, écrit comme pour un morceau. */
export const readSongInstruments = (song) => readCodes(song.ins);
export function chooseSongInstrument(song, position, code) {
  const codes = readSongInstruments(song);
  while (codes.length <= position) codes.push("");
  codes[position] = code;
  while (codes.length && !codes[codes.length - 1]) codes.pop();
  if (codes.length) song.ins = codes.map((one) => one || UNKNOWN).join(SEPARATOR);
  else delete song.ins;
}

/** Instruments de tous les sets et de toutes les chansons, pour savoir si les pastilles servent. */
export const listWrittenInstruments = ({ zs: sets, songs = [] }) =>
  [...sets, ...songs].map(({ ins }) => ins);

/** Nombre de musiciens connus : les pastilles des titres et les prénoms choisis. */
export const countPlayers = (band) =>
  Math.max(1, countWrittenPlayers(band), ...Object.keys(band.pla || {}).map((key) => +key + 1));

export const countWrittenPlayers = (band) =>
  Math.max(
    0,
    ...band.zs.flatMap((set) => readTuneInstruments(set).map((codes) => codes.length)),
    ...(band.songs || []).map((song) => readSongInstruments(song).length),
  );

export const getPlayerName = (band, position) => band.pla?.[position] || "";

/** Un prénom déjà pris change de place avec l'autre. */
export function namePlayer(band, position, name) {
  const players = { ...band.pla };
  const taken = Object.keys(players).find((key) => name && players[key] === name);
  if (taken !== undefined) players[taken] = players[position] || "";
  players[position] = name;
  band.pla = players;
}

export function removeLastPlayer(band) {
  const players = { ...band.pla };
  delete players[countPlayers(band) - 1];
  band.pla = players;
}
