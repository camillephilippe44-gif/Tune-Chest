/** Sites d'écoute : adresse de recherche, nom d'un lien, adresse pour ouvrir l'appli du site. */

import { readSettingText } from "../../shared/storage.js";

const YOUTUBE_CHANNELS = { benfiddle: "Benoît Volant", fergalscahill: "Fergal Scahill" };

const encode = encodeURIComponent;
const searchChannel = (channel) => (query, title) =>
  `https://www.youtube.com/@${channel}/search?query=${encode(title)}`;

/** `getSearchUrl(titre et rythme, titre seul)` */
export const PLATFORMS = [
  {
    name: "YouTube",
    emoji: "▶️",
    domain: "youtube.com",
    getSearchUrl: (query) => `https://www.youtube.com/results?search_query=${encode(query)}`,
  },
  {
    name: "Spotify",
    emoji: "🟢",
    domain: "spotify.com",
    getSearchUrl: (query) => `https://open.spotify.com/search/${encode(query)}`,
  },
  {
    name: "Deezer",
    emoji: "🟣",
    domain: "deezer.com",
    getSearchUrl: (query) => `https://www.deezer.com/search/${encode(query)}`,
  },
  {
    name: "Apple Music",
    emoji: "🍎",
    domain: "music.apple.com",
    getSearchUrl: (query) => `https://music.apple.com/search?term=${encode(query)}`,
  },
  {
    name: "SoundCloud",
    emoji: "🟠",
    domain: "soundcloud.com",
    getSearchUrl: (query) => `https://soundcloud.com/search?q=${encode(query)}`,
  },
  {
    name: "Bandcamp",
    emoji: "🔵",
    domain: "bandcamp.com",
    getSearchUrl: (query) => `https://bandcamp.com/search?q=${encode(query)}`,
  },
  {
    name: YOUTUBE_CHANNELS.benfiddle,
    emoji: "▶️",
    domain: "youtube.com",
    detail: "chaîne YouTube",
    getSearchUrl: searchChannel("benfiddle"),
  },
  {
    name: YOUTUBE_CHANNELS.fergalscahill,
    emoji: "▶️",
    domain: "youtube.com",
    detail: "chaîne YouTube",
    getSearchUrl: searchChannel("fergalscahill"),
  },
];

const FAVORITE_PLATFORM = "tc_plat";
/** Plateforme choisie dans ⚙️ Réglages, ou `undefined`. */
export function findFavoritePlatform() {
  const chosen = readSettingText(FAVORITE_PLATFORM);
  return PLATFORMS.find(({ name }) => name === chosen);
}
export const getPreferredPlatform = () => findFavoritePlatform() || PLATFORMS[0];

/** `hosts` : fins d'adresse du site. */
const SITES = [
  { hosts: ["youtube.com", "youtu.be"], name: "YouTube", emoji: "▶️", domain: "youtube.com" },
  {
    hosts: ["spotify.com", "spotify.link"],
    name: "Spotify",
    emoji: "🟢",
    domain: "spotify.com",
  },
  {
    hosts: ["deezer.com", "deezer.page.link"],
    name: "Deezer",
    emoji: "🟣",
    domain: "deezer.com",
  },
  { hosts: ["apple.com"], name: "Apple Music", emoji: "🍎", domain: "music.apple.com" },
  { hosts: ["soundcloud.com"], name: "SoundCloud", emoji: "🟠", domain: "soundcloud.com" },
  { hosts: ["bandcamp.com"], name: "Bandcamp", emoji: "🔵", domain: "bandcamp.com" },
  { hosts: ["thesession.org"], name: "The Session", emoji: "🎻", domain: "thesession.org" },
  { hosts: ["tidal.com"], name: "Tidal", emoji: "🌊", domain: "tidal.com" },
  { hosts: ["qobuz.com"], name: "Qobuz", emoji: "🎼", domain: "qobuz.com" },
];

function parseUrl(url) {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

const isHostOf = (host, site) => host === site || host.endsWith(`.${site}`);

export const isYouTube = (url) => describeSite(url).name === "YouTube";

/** Rend `{ name, emoji, domain }` ; un site inconnu porte le nom de son adresse. */
export function describeSite(url) {
  const host = parseUrl(url)?.hostname ?? "";
  const site = SITES.find(({ hosts }) => hosts.some((known) => isHostOf(host, known)));
  return site ?? { name: host.replace(/^(www|m|music|open)\./, ""), emoji: "🔗", domain: host };
}

/** Nom d'une chaîne YouTube connue, d'après son adresse `/@nom`. */
export function findChannelName(url) {
  const [, handle] = /\/@([^/?#]+)/.exec(url || "") ?? [];
  return handle && YOUTUBE_CHANNELS[handle.toLowerCase()];
}

/**
 * Sur mobile, l'appli YouTube ignore la recherche dans une chaîne : on cherche alors
 * « nom de la chaîne + titre » dans tout YouTube.
 */
export function widenChannelSearch(url) {
  const { hostname = "", pathname = "", searchParams } = parseUrl(url) ?? {};
  const [, handle] = /^\/@([^/]+)\/search\/?$/.exec(pathname) ?? [];
  if (!handle || !isHostOf(hostname, "youtube.com")) return url;
  const query = `${findChannelName(url) || handle} ${searchParams.get("query") || ""}`;
  return `https://www.youtube.com/results?search_query=${encode(query)}`;
}

/** Adresse qui ouvre l'appli du site au lieu de Safari, ou `null` si on ne la connaît pas. */
export function getAppUrl(url) {
  const parsed = parseUrl(url);
  if (!parsed) return null;
  const { pathname, search, searchParams } = parsed;
  const host = parsed.hostname.replace(/^(www|m)\./, "");
  if (isHostOf(host, "youtube.com")) return `youtube://www.youtube.com${pathname}${search}`;
  if (host === "youtu.be") return `youtube://www.youtube.com/watch?v=${pathname.slice(1)}`;
  if (host === "open.spotify.com") return getSpotifyAppUrl(pathname);
  if (host === "music.apple.com") return `music://music.apple.com${pathname}${search}`;
  if (isHostOf(host, "deezer.com")) return `deezer://www.deezer.com${pathname}${search}`;
  if (host === "soundcloud.com" && pathname === "/search") {
    return `soundcloud://search?q=${encode(searchParams.get("q") || "")}`;
  }
  return null;
}

function getSpotifyAppUrl(pathname) {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] === "search") return `spotify:search:${parts.slice(1).join("/")}`;
  if (parts.length < 2) return null;
  return `spotify:${parts.slice(-2).join(":")}`;
}
