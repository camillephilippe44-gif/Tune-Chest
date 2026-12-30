/**
 * Grille d'une chanson : `song.zg`, grille libre (la même que pour les sets d'un groupe). Une
 * ancienne grille à cases (`song.grid`) écrite à la main est encore montrée et reprise telle quelle.
 * Dans un groupe, chacun peut avoir la sienne et choisir celle qu'il voit (shared/member-sheets.js).
 */
import { setCssVariables } from "../../shared/dom.js";
import {
  createCellGrid,
  createFreeSheet,
  createGridElementId,
  isGridFilled,
} from "../../bridges/songs.js";
import { getMyId } from "../../bridges/common.js";
import { getMySet } from "../../services/my-sets.js";
import { pickSheet, SONG_FIELD } from "../../shared/member-sheets.js";
import { hashText } from "./lyrics-model.js";
import { getShift } from "./transposition.js";

const BARS_PER_LINE = 8;

/** Grille faite automatiquement d'après les paroles (6.0), jamais retouchée : elle est ignorée. */
const isAutomatic = ({ ly, m: bars }) => Boolean(ly && ly.h === hashText(JSON.stringify(bars)));
export const hasCellGrid = (song) =>
  Boolean(song && isGridFilled(song.grid) && !isAutomatic(song.grid));
/** Grille libre que je vois : celle que j'ai choisie, sinon la mienne, puis celle du groupe. */
export function getShownSheet(song) {
  const wanted = getMySet(`song/${song.id}`).gv;
  return pickSheet(song, { wanted, me: getMyId(), field: SONG_FIELD })?.sheet || null;
}
/** Copie à garder ou à envoyer hors du groupe : seulement la grille que je vois. */
export function keepShownGrid({ gs: _sheets, gp: _proposals, gb: _author, ...song }) {
  const sheet = getShownSheet({ ...song, gs: _sheets });
  return sheet ? { ...song, zg: sheet } : song;
}
const hasFreeGrid = (song) => Boolean(getShownSheet(song));
export const hasGrid = (song) => Boolean(song && (hasFreeGrid(song) || hasCellGrid(song)));

/** Grille de la chanson, ou `null`. */
export function createSongGrid(song, fontSize) {
  const shift = getShift(song);
  if (hasFreeGrid(song)) {
    const sheet = document.createElement("div");
    sheet.className = "zgv";
    setCssVariables(sheet, { "font-size": `${fontSize}px` });
    sheet.append(createFreeSheet(getShownSheet(song), shift));
    return sheet;
  }
  return hasCellGrid(song) ? createCellGrid(song.grid, fontSize, shift) : null;
}

/** Reprend une grille à cases en grille libre : 8 mesures par ligne, avec ses parties. */
export function convertCellGrid({ m: bars, sn: sections, rep: repeats }) {
  const elements = [];
  const addLines = (start, end, repeat) => {
    for (let i = start; i < end; i += BARS_PER_LINE) {
      const line = {
        id: createGridElementId(),
        k: "s",
        m: bars
          .slice(i, Math.min(end, i + BARS_PER_LINE))
          .map((bar) => (bar.length ? [...bar] : ["%"])),
      };
      if (repeat > 1) line.rp = repeat;
      elements.push(line);
    }
  };
  if (sections?.n === bars.length) {
    sections.i.forEach(([start, title], index) => {
      if (title) elements.push({ id: createGridElementId(), k: "h", tx: title });
      addLines(start, sections.i[index + 1]?.[0] ?? bars.length, 1);
    });
  } else {
    for (let start = 0; start < bars.length; start += BARS_PER_LINE) {
      const end = Math.min(bars.length, start + BARS_PER_LINE);
      addLines(start, end, repeats?.[start / BARS_PER_LINE] || 1);
    }
  }
  return { e: elements };
}
