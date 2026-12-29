/**
 * Contenu d'une setlist de concert : ses éléments (items), chacun avec sa nature (k).
 * Suite (s), morceau (m), chanson (c), set du groupe (z) ou titre de partie (t).
 * Les champs nm et nsub remplacent le titre et le détail affichés.
 */
import { writeFirstNames } from "../../bridges/band-names.js";
import { getKeyLabel } from "../../shared/music/tune-keys.js";
import { getMyReminder } from "../../services/my-sets.js";
import {
  followInstruments,
  hasSeveralInstruments,
  writeInstruments,
} from "../../shared/instruments/instruments.js";
import { describeWho } from "../../shared/set-presenter.js";
import { SONG_COLOR } from "../../shared/song-color.js";
import { cleanSetName, findTune, getSets, guessSetCategory } from "../../bridges/common.js";
import { categoryLabel, rhythmColor } from "../../bridges/setlists.js";
import { findBandSet, findSharedSet } from "../../bridges/songs.js";
import { copyDetails, describeSinger, findSharedOrOwnSong, TUNE_TYPE } from "./library.js";
import { getPlayedSong } from "./transposition.js";

const SET = "s";
const TUNE = "m";
export const BAND_SET = "z";
export const SONG = "c";
export const HEADING = "t";
/** Titre d'une suite qui n'existe plus. */
export const DELETED_SET = "(suite supprimée)";
const UNKNOWN_RHYTHM = "?";
const MEDLEY = "medley";
const COLORS = { neutral: "#8e8e93", unknownTune: "#6b7cff" };
const PACKED_FIELDS = [
  "who",
  "en",
  "io",
  "ins",
  "txt",
  "nm",
  "nsub",
  "title",
  "sub",
  "ty",
  "r",
  "du",
  "tr",
];

export function ensureUid(set) {
  if (!set.uid) {
    const random = Math.random().toString(36).slice(2, 8);
    set.uid = `u${random}${Date.now().toString(36)}`;
  }
  return set.uid;
}

export const findItemSet = ({ u: uid }) =>
  getSets().find((set) => set.uid && set.uid === uid) || (uid && findSharedSet(uid)) || undefined;
export const findItemSong = ({ sid }) => findSharedOrOwnSong(sid);

const LONG_DATE = { day: "numeric", month: "long", year: "numeric" };

const isSongTune = ({ k, ty }) => k === SONG && ty === TUNE_TYPE;
const hasRhythm = ({ r: rhythm }) => Boolean(rhythm) && rhythm !== UNKNOWN_RHYTHM;

/** Couleur d'une chanson, ou d'un morceau joué sans partition. */
export function getSongColor(song) {
  if (song.ty !== TUNE_TYPE) return SONG_COLOR;
  return hasRhythm(song) ? rhythmColor(song.r) : COLORS.unknownTune;
}

export function getItemColor(item) {
  if (item.k === HEADING) return COLORS.neutral;
  if (item.k === TUNE) return rhythmColor(findTune(item.tid)?.rhythm);
  if (item.k === SONG) return getSongColor(item);
  if (item.k === BAND_SET) return rhythmColor(findBandSet(item.z)?.rhythm);
  const set = findItemSet(item);
  return set ? rhythmColor(guessSetCategory(set.ids)) : COLORS.neutral;
}

export function countItems({ items }) {
  const count = (test) => items.filter(test).length;
  return {
    s: count(({ k }) => k === SET || k === BAND_SET),
    m: count((item) => item.k === TUNE || isSongTune(item)),
    c: count((item) => item.k === SONG && !isSongTune(item)),
  };
}

const formatDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString("fr-FR", LONG_DATE);

/** Date, lieu et informations, sur une ligne. */
export const describeEvent = ({ date, lieu, info }) =>
  [date && formatDate(date), lieu, info].filter(Boolean).join(" · ");

/** Instruments notés dans la setlist, sinon ceux du set ou de la chanson du groupe. */
const getInstruments = (item) =>
  item.ins || findBandSet(item.z)?.instruments || findItemSong(item)?.ins || "";

/** Rien si chacun, dans le groupe, ne joue que d'un instrument. */
function followUsefulInstruments(items) {
  const texts = items.map(getInstruments);
  const set = items.map((item) => item.k === BAND_SET && findBandSet(item.z)).find(Boolean);
  const isUseful = hasSeveralInstruments([...texts, ...(set?.bandInstruments || [])]);
  return isUseful ? followInstruments(texts) : texts.map(() => null);
}

/** En secondes : celle écrite dans la setlist, sinon celle du set ou de la chanson. */
const getDuration = (item) => item.du || getUsualDuration(item);
export const getUsualDuration = (item) =>
  (item.k === BAND_SET && findBandSet(item.z)?.duration) ||
  (item.k === SONG && findItemSong(item)?.du) ||
  0;

/**
 * Lignes à afficher : `{ k, num, title, sub, tag, who, speaker, isChained, isOnIntro, txt,
 * ownText, musicians, duration, songKey, titleParts, subParts }`. `who` réunit `isChained`,
 * `speaker` et `isOnIntro` ; `ownText` : mes rappels à moi ; `musicians` : instruments de chacun
 * (shared/instruments/) ; `songKey` : `{ key, capo }`, comme je joue la chanson ; `titleParts` ou
 * `subParts` : morceaux `{ title, key, capo }` dont le titre ou le détail est fait
 * (shared/title-parts/).
 */
export function describeItems({ items }) {
  const followed = followUsefulInstruments(items);
  let number = 0;
  return items.map((item, index) => {
    const line = {
      k: item.k,
      who: describeWho({ ...item, who: writeFirstNames(item.who) }),
      speaker: item.who?.trim() || "",
      isChained: Boolean(item.en),
      isOnIntro: Boolean(item.io),
      txt: item.txt || "",
      ownText: getMyReminder(item.uid),
      musicians: followed[index],
      duration: getDuration(item),
    };
    if (item.k === HEADING) return { ...line, title: item.title || "" };
    number += 1;
    return { ...line, num: number, ...describeItem(item) };
  });
}

function describeItem(item) {
  if (item.k === SONG) return describeSongItem(item);
  const details = (DESCRIPTIONS[item.k] || describeSetItem)(item);
  const hasOwnDetail = item.nsub != null && item.nsub !== "";
  return {
    title: item.nm || details.title,
    sub: hasOwnDetail ? item.nsub : details.sub,
    tag: details.tag,
    ...placeParts(details, { isRenamed: Boolean(item.nm), hasOwnDetail }),
  };
}

/** Les morceaux se lisent dans le titre du set s'il en est fait, sinon dans le détail. */
function placeParts({ title, sub, parts }, { isRenamed, hasOwnDetail }) {
  if (!parts?.length) return {};
  if (!isRenamed && title === joinPartTitles(parts)) return { titleParts: parts };
  return sub && !hasOwnDetail ? { subParts: parts } : {};
}
const joinPartTitles = (parts) => parts.map(({ title }) => title).join(" / ");

/** `{ key, capo }`, ou `null` si on ne connaît ni l'une ni l'autre. */
function describePlayedKey(song) {
  const { key, capo } = song ? getPlayedSong(song) : {};
  return key || capo ? { key, capo } : null;
}

function describeSongItem(item) {
  const tuneTag = hasRhythm(item) ? item.r : "morceau";
  const song = findItemSong(item);
  return {
    songKey: describePlayedKey(song),
    title: item.title || "Chanson",
    sub: [describeSinger(song), item.sub].filter(Boolean).join(" · "),
    tag: isSongTune(item) ? tuneTag : "chanson",
  };
}

function describeTuneItem(item) {
  const tune = findTune(item.tid);
  if (!tune) return { title: item.n || "(morceau supprimé)", sub: "", tag: "" };
  const key = getKeyLabel(tune);
  return { title: tune.title, sub: key, tag: tune.rhythm, parts: [{ title: tune.title, key }] };
}

/** Rythme du set ; un medley donne ses rythmes dans l'ordre joué : « Strathspey / Reel / Jig ». */
function describeRhythms(category, rhythms) {
  if (category !== MEDLEY) return category ? categoryLabel(category) : "";
  const labels = rhythms.filter((rhythm) => rhythm && rhythm !== UNKNOWN_RHYTHM).map(categoryLabel);
  const changes = labels.filter((label, index) => label !== labels[index - 1]);
  return changes.join(" / ") || categoryLabel(MEDLEY);
}

function describeSetItem(item) {
  const set = findItemSet(item);
  if (!set) return { title: item.n || DELETED_SET, sub: "", tag: "" };
  const tunes = set.ids.map(findTune).filter(Boolean);
  const parts = tunes.map((tune) => ({
    title: cleanSetName(tune.title),
    key: getKeyLabel(tune),
  }));
  const tag = describeRhythms(
    guessSetCategory(set.ids),
    tunes.map(({ rhythm }) => rhythm),
  );
  return {
    parts,
    title: cleanSetName(set.name),
    sub: parts.map(({ title }) => title).join(" · "),
    tag: tag + (set.num ? ` n° ${set.num}` : ""),
  };
}

/** Le nom reste écrit si le groupe a retiré ce set. */
function describeBandSetItem({ z: id, n: name }) {
  const set = findBandSet(id);
  if (!set) return { title: name || DELETED_SET, sub: "", tag: "" };
  const titles = set.titles === set.name ? "" : set.titles;
  const tag = describeRhythms(set.rhythm, set.rhythms);
  return { title: set.name, sub: titles, tag, parts: set.parts };
}

const DESCRIPTIONS = { [TUNE]: describeTuneItem, [BAND_SET]: describeBandSetItem };

export function writeAsText(setlist) {
  const event = describeEvent(setlist);
  const title = `🎤 ${setlist.name}${event ? ` — ${event}` : ""}`;
  return `${title}\n\n${describeItems(setlist).map(writeLine).join("\n")}`;
}

function writeLine({ k: kind, num, title, sub, tag, who, txt, musicians }) {
  const singer = who ? `🎙 ${who} ` : "";
  if (kind === HEADING) {
    return `— ${title} —${who || txt ? `\n    ${singer}${txt}` : ""}`;
  }
  const isSong = kind === SONG;
  const icon = isSong && tag === "chanson" ? "🎵 " : "";
  const category = tag && !isSong ? ` (${tag})` : "";
  const detail = sub ? `${isSong ? " — " : " : "}${sub}` : "";
  const separator = who && txt ? "— " : "";
  const remark = who || txt ? `\n    ${singer}${separator}${txt}` : "";
  const instruments = musicians ? ` [${writeInstruments(musicians)}]` : "";
  return `${num}. ${icon}${title}${category}${detail}${instruments}${remark}`;
}

/** Setlist prête à envoyer, avec le contenu des chansons. */
export const packSetlist = ({ name, date, lieu, info, pr, prs, items }) => ({
  name,
  date: date || "",
  lieu: lieu || "",
  info: info || "",
  ...pick({ pr, prs }, ["pr", "prs"]),
  items: items.map(packItem),
});

/** Hors du groupe, son set n'est plus qu'un titre. */
function packBandSet(item) {
  const { title, sub } = describeItem(item);
  const instruments = getInstruments(item);
  return {
    ...{ k: SONG, ty: TUNE_TYPE, title, sub },
    ...pick(item, ["who", "en", "io", "txt", "tr"]),
    ...(getDuration(item) && { du: getDuration(item) }),
    ...(instruments && { ins: instruments }),
  };
}

/** Une présentation de 0 seconde compte aussi. */
const isWritten = (value) => Boolean(value) || value === 0;
const pick = (item, names) =>
  Object.fromEntries(
    names.filter((name) => isWritten(item[name])).map((name) => [name, item[name]]),
  );

function packItem(item) {
  if (item.k === BAND_SET) return packBandSet(item);

  const packed = { k: item.k, ...pick(item, PACKED_FIELDS) };
  if (item.k === SET) {
    ensureUid(findItemSet(item) || {});
    packed.u = item.u;
    packed.n = item.n || "";
  }
  if (item.k === TUNE) packed.tid = String(item.tid);
  const song = item.k === SONG && findItemSong(item);
  if (song) packed.song = packItemSong(song);
  return packed;
}

const packItemSong = (song) => ({
  title: song.title,
  sub: song.sub || "",
  ty: song.ty || "",
  r: song.r || "",
  ctx: song.ctx || [],
  ltx: song.ltx || "",
  ...copyDetails(song),
});
