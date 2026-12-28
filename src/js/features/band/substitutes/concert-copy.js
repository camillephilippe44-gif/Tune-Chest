/**
 * Copie d'un seul concert, la seule chose qu'un remplaçant reçoit du groupe. Calcul pur, testé.
 *
 * `{ v, band: nom, ev: { id, ty, d, h, ti, lieu, adr, info, opt… }, fol: dossier des enregistrements,
 * sls: [{ id, n: nom, ok, it: titres }], gone }`. Un titre : `{ id, k, t, s, r, who, txt, tu:
 * morceaux, nt: note, g: grille, l: liens, so: chanson }`.
 *
 * Elle ne contient ni les comptes, ni les contacts, ni les réponses, ni les propositions. Elle ne
 * dépend que du groupe : tous les titulaires fabriquent exactement la même.
 */
import { cleanSetName } from "../../../core/tunes/titles.js";
import { describeWho } from "../../../shared/set-presenter.js";
import { copyData } from "../../../shared/lists.js";
import { listSheets } from "../../../shared/member-sheets.js";
import { describeSetItems, getSetRhythm, listSetTitles } from "../repertoire/sets.js";

const FORMAT = 1;
const EVENT_FIELDS = ["id", "ty", "d", "h", "ti", "lieu", "info", "opt"].concat(
  ["hg", "hb", "dur", "ses", "adr"], // Horaires, temps de jeu et adresse : core/concerts.js
);
const TUNE_FIELDS = ["title", "rhythm", "key", "pk", "abc", "grid"];
const HEADING = "t";
const SONG = "c";
const TUNE = "m";
const BAND_SET = "z";
const isKnown = (value) => Boolean(value) && value !== "?";

const pick = (source, names) =>
  Object.fromEntries(names.filter((name) => source[name]).map((name) => [name, source[name]]));

/** `packSong(chanson)` : chanson prête à montrer. */
export function buildConcertCopy(band, { event }, packSong) {
  const setlists = (band.sls || []).filter(({ ev: eventId }) => eventId === event.id);
  return copyData({
    v: FORMAT,
    band: band.name,
    ev: pick(event, EVENT_FIELDS),
    fol: event.fol || undefined,
    sls: setlists.map(({ id, name, ok: validation, items = [] }) => ({
      id,
      n: name,
      ok: validation ? 1 : undefined,
      it: items.map((item, index) => ({
        id: item.uid || String(index),
        k: item.k,
        who: describeWho(item) || undefined,
        txt: item.txt || undefined,
        ...describeItem(band, item, packSong),
      })),
    })),
  });
}

/** Date supprimée ou pas retenue : le remplaçant doit le savoir. */
export const markAsGone = (copy) => ({ ...copy, gone: 1 });

function describeItem(band, item, packSong) {
  if (item.k === HEADING) return { t: item.title || "" };
  if (item.k === SONG) return describeSong(band, item, packSong);
  if (item.k === BAND_SET) return describeSet(band, item);
  if (item.k === TUNE) return describeTune(band, item);
  return { t: item.nm || item.n || "", s: item.nsub || undefined };
}

function describeSong({ songs = [] }, item, packSong) {
  const song = songs.find(({ id }) => id === item.sid);
  return {
    t: item.title || song?.title || "",
    s: item.sub || undefined,
    so: song && {
      ...packPublicSong(song, packSong),
      lead: song.lead || undefined,
      bv: song.bv || undefined,
    },
  };
}
/** Sans la note personnelle de celui qui envoie. */
function packPublicSong(song, packSong) {
  const { notes, ...content } = packSong(song);
  return content;
}

function describeTune({ rt: tunes = [] }, item) {
  const tune = tunes.find(({ id }) => id === item.tid);
  if (!tune) return { t: item.nm || item.n || "" };
  return {
    t: item.nm || tune.title,
    s: item.nsub || undefined,
    r: isKnown(tune.rhythm) ? tune.rhythm : undefined,
    tu: [pick(tune, TUNE_FIELDS)],
  };
}

function describeSet(band, item) {
  const set = band.zs?.find(({ id }) => id === item.z);
  if (!set) return { t: item.nm || item.n || "", s: item.nsub || undefined };
  const titles = listSetTitles(band, set);
  const name = item.nm || cleanSetName(set.name) || titles || item.n || "";
  const rhythm = getSetRhythm(band, set);
  return {
    t: name,
    s: item.nsub || (titles === name ? undefined : titles),
    r: isKnown(rhythm) ? rhythm : undefined,
    tu: describeSetItems(band, set).map(({ tune, title, key, rhythm: tuneRhythm }) => ({
      ...(tune && pick(tune, TUNE_FIELDS)),
      title,
      key: key || undefined,
      rhythm: isKnown(tuneRhythm) ? tuneRhythm : undefined,
    })),
    ins: item.ins || set.ins || undefined,
    nt: set.nt || undefined,
    g: findSharedSheet(band, set),
    l: set.au?.length ? set.au.map(({ u, n }) => ({ u, n })) : undefined,
  };
}

/** Grille du set, ou celles de ses morceaux à la suite ; la même chez tous les titulaires. */
function findSharedSheet(band, set) {
  const [first] = listSheets(set);
  if (first) return first.sheet;
  const elements = describeSetItems(band, set).flatMap(({ item, title }) => {
    const [own] = listSheets(item);
    return own ? [{ id: `t${item.id}`, k: "h", tx: title }, ...own.sheet.e] : [];
  });
  return elements.length ? { e: elements } : undefined;
}
