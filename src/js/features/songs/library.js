/** Chansons de la personne, des groupes et des setlists partagées : recherche, ajout, copie. */
import { getMusicianFirstName } from "../../bridges/band-names.js";
import { createRandomId } from "../../shared/ids.js";
import {
  getSetlists,
  getSongs,
  normalizeTitle,
  saveData,
  translate,
} from "../../bridges/common.js";
import {
  findSharedSong,
  hashContent,
  isGridFilled,
  listBandsWithSongs,
} from "../../bridges/songs.js";
import { readSingers } from "../../shared/singers.js";
import { listSheets, SONG_FIELD } from "../../shared/member-sheets.js";
import { hasGrid, keepShownGrid } from "./song-grid.js";

/** Une « chanson » peut aussi être un morceau joué sans partition. */
export const TUNE_TYPE = "m";
const COPIED_FIELDS = ["key", "capo", "bpm", "du", "auth", "link", "links", "abc", "abl"];
const copy = (value) => JSON.parse(JSON.stringify(value));

/** Chansons d'autres musiciens, ouvertes en lecture. */
const visitedSongs = {};

export const isVisitedSong = (song) => visitedSongs[song.id] === song;
export const isOwnSong = (song) => getSongs().includes(song);
export const findBand = (song) => listBandsWithSongs().find(({ songs }) => songs?.includes(song));

export function findSong(id) {
  const wanted = String(id);
  const own = getSongs().find((song) => song.id === wanted) || visitedSongs[wanted];
  if (own) return own;
  for (const { songs = [] } of listBandsWithSongs()) {
    const song = songs.find((candidate) => candidate.id === wanted);
    if (song) return song;
  }
  return findSharedSong(id);
}

/** Chanson d'une setlist : la sienne, celle d'un groupe, ou celle de la setlist partagée. */
export const findSharedOrOwnSong = (id) => (id != null ? findSong(id) : undefined);

/** Copie temporaire d'une chanson publique. */
export function visitSong(content) {
  const song = copy(content);
  song.id = `pub${hashContent(JSON.stringify(content))}`;
  visitedSongs[song.id] = song;
  return song;
}

/** Ajoute une chanson, ou complète celle qui a déjà ce titre. */
export function addSong(title, artist, contexts = [], type, rhythm) {
  const name = String(title || "").trim();
  if (!name) return null;
  const known = getSongs().find((song) => normalizeTitle(song.title) === normalizeTitle(name));
  if (known) {
    if (artist && !known.sub) known.sub = artist;
    addContexts(known, contexts || []);
    return known;
  }
  const song = createSong(name, artist, contexts || []);
  if (type === TUNE_TYPE) {
    song.ty = TUNE_TYPE;
    if (rhythm) song.r = rhythm;
  }
  getSongs().push(song);
  return song;
}

function addContexts(song, contexts) {
  for (const context of contexts) {
    song.ctx ??= [];
    if (!song.ctx.includes(context)) song.ctx.push(context);
  }
}

export const createSong = (title, artist = "", contexts = []) => ({
  id: createRandomId("g"),
  title,
  sub: artist || "",
  ctx: [...contexts],
});

export function deleteSong(song) {
  const songs = getSongs();
  songs.splice(songs.indexOf(song), 1);
  saveData();
}

/**
 * Infos, grille et mise en forme d'une chanson, sans ses paroles ni ses traits au stylet. Dans un
 * groupe, la première des grilles : la même, quel que soit celui qui envoie.
 */
export const copyDetails = (song) => ({
  ...Object.fromEntries(COPIED_FIELDS.map((name) => [name, song[name] || undefined])),
  grid: isGridFilled(song.grid) ? copy(song.grid) : undefined,
  zg: copyFirstSheet(song),
  lst: song.lst ? { ...song.lst } : undefined,
  lfm: song.lfm || undefined,
});

function copyFirstSheet(song) {
  const [first] = listSheets(song, SONG_FIELD);
  return first && copy(first.sheet);
}

/** Chanson à envoyer ou à publier (sans les traits au stylet, qui restent à soi). */
export const packSong = (song) =>
  copy({
    title: song.title,
    sub: song.sub || "",
    ty: song.ty || "",
    r: song.r || "",
    ctx: song.ctx || [],
    ltx: song.ltx || "",
    lweb: song.lweb,
    ...copyDetails(song),
    notes: song.notes || undefined,
  });

/**
 * Ajoute une chanson reçue si on ne l'a pas déjà avec ses paroles ou sa grille. Rend 1 ou 0.
 * `isToLearn` : la mettre aussi dans « À apprendre ».
 */
export function importSong(received, { isToLearn = false } = {}) {
  if (!received?.title) return 0;
  const title = normalizeTitle(received.title);
  const known = getSongs().find((song) => normalizeTitle(song.title) === title);
  if (known && (known.ltx || hasGrid(known))) return 0;
  const song = addSong(received.title, received.sub, received.ctx, received.ty, received.r);
  if (!song) return 0;
  const details = copy({ ...copyDetails(received), notes: received.notes });
  for (const [name, value] of Object.entries(details)) if (value != null) song[name] = value;
  if (received.ltx) song.ltx = received.ltx;
  if (received.lweb) song.lweb = 1;
  if (isToLearn) song.learn = true;
  return 1;
}

/** Copie d'une chanson du groupe dans ses propres chansons, sans le chanteur ni les instruments du groupe. */
export function copyToOwnSongs(song) {
  const { lead, bv, ins, ...content } = copy(keepShownGrid(song));
  getSongs().push({ ...content, id: createRandomId("g"), ctx: [] });
  saveData();
}

/** Les setlists gardent une copie du titre et de l'artiste. */
export function updateInSetlists(song, field) {
  for (const { items } of getSetlists()) {
    for (const item of items) if (item.sid === song.id) item[field] = song[field] || "";
  }
}

/** « 🎤 Rémi + chœurs Cam » : qui chante la chanson dans le groupe. */
export function describeSinger({ lead, bv: backing } = {}) {
  const leads = readSingers(lead).map(getMusicianFirstName).join(", ");
  const others = readSingers(backing).map(getMusicianFirstName).join(", ");
  const parts = [leads, others && `${translate("chœurs")} ${others}`].filter(Boolean);
  return parts.length ? `🎤 ${parts.join(" + ")}` : "";
}

/** Une ligne d'infos : chanteur, artiste, auteur, tonalité, capo, tempo. */
export const describeSong = ({ lead, bv, sub: artist, auth: author, key, capo, bpm }) =>
  [
    describeSinger({ lead, bv }),
    artist,
    author && `✍ ${author}`,
    key && `🎼 ${key}`,
    capo && `capo ${capo}`,
    bpm && `♩ ${bpm}`,
  ]
    .filter(Boolean)
    .join(" · ");
