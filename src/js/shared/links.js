/**
 * Liens vers un enregistrement (Google Drive, YouTube, Apple Music…) : le son reste chez le site.
 * Calcul pur, testé par tests/unit/links.test.mjs.
 */
import { getDriveFileUrl } from "./google-drive.js";

/** Fichier audio lu par notre lecteur. */
export const AUDIO = "audio";
/** Lecteur du site, montré dans la page. */
export const EMBEDDED = "embedded";
/** S'ouvre dans le navigateur ou l'appli du site. */
export const EXTERNAL = "external";

export const YOUTUBE = "YouTube";
export const GOOGLE_DRIVE = "Google Drive";
const MUSIC_SERVICES = {
  "music.apple.com": "Apple Music",
  "open.spotify.com": "Spotify",
  "deezer.com": "Deezer",
  "deezer.page.link": "Deezer",
};
const AUDIO_FILE = /\.(mp3|m4a|aac|wav|ogg|opus|flac|mp4|mov)$/i;

/**
 * Rend `{ kind, site, source, height, fileName }`, ou `null` si ce n'est pas un lien.
 * `source` : adresse à lire ; `height` : hauteur du lecteur du site ; `direct` : adresse du fichier
 * lui-même, à essayer avant le lecteur du site.
 */
export function describeLink(link) {
  let url;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes(".")) return null;
  const host = url.hostname.replace(/^www\./, "");
  if (host === "drive.google.com" || host === "docs.google.com") return describeDrive(url);
  if (isSite(host, "dropbox.com")) return describeDropbox(url);
  if (host === "youtu.be" || isSite(host, "youtube.com")) return describeYoutube(url, host);
  if (host === "soundcloud.com") return describeSoundcloud(link);
  const service = Object.keys(MUSIC_SERVICES).find((name) => isSite(host, name));
  if (service) return { kind: EXTERNAL, site: MUSIC_SERVICES[service] };
  if (!AUDIO_FILE.test(url.pathname)) return { kind: EXTERNAL, site: host };
  return { kind: AUDIO, site: host, source: url.href, fileName: getFileName(url) };
}

const isSite = (host, name) => host === name || host.endsWith(`.${name}`);

function describeDrive(url) {
  const [, idInPath] = /\/file\/(?:u\/\d+\/)?d\/([\w-]+)/.exec(url.pathname) || [];
  const idInQuery = /^\/(open|uc)$/.test(url.pathname) ? url.searchParams.get("id") : "";
  const id = idInPath || idInQuery;
  if (!id || !/^[\w-]+$/.test(id)) return { kind: EXTERNAL, site: GOOGLE_DRIVE };
  const key = url.searchParams.get("resourcekey");
  const query = key ? `?resourcekey=${encodeURIComponent(key)}` : "";
  const source = `https://drive.google.com/file/d/${id}/preview${query}`;
  // Un ancien lien protégé par une clé ne se lit que dans le lecteur de Google.
  const direct = key ? null : getDriveFileUrl(id);
  return { kind: EMBEDDED, site: GOOGLE_DRIVE, source, height: 130, direct };
}

function describeDropbox(url) {
  if (!/^\/(s|scl\/fi)\//.test(url.pathname)) return { kind: EXTERNAL, site: "Dropbox" };
  url.searchParams.delete("dl");
  url.searchParams.set("raw", "1");
  return { kind: AUDIO, site: "Dropbox", source: url.href, fileName: getFileName(url) };
}

function describeYoutube(url, host) {
  const [, idInPath] = /^\/(?:shorts|live|embed)\/([\w-]+)/.exec(url.pathname) || [];
  const id = host === "youtu.be" ? url.pathname.slice(1) : url.searchParams.get("v") || idInPath;
  if (!/^[\w-]{6,}$/.test(id || "")) return { kind: EXTERNAL, site: YOUTUBE };
  const source = `https://www.youtube-nocookie.com/embed/${id}?playsinline=1`;
  return { kind: EMBEDDED, site: YOUTUBE, source, height: 200 };
}

function describeSoundcloud(link) {
  const source = `https://w.soundcloud.com/player/?url=${encodeURIComponent(link)}`;
  return { kind: EMBEDDED, site: "SoundCloud", source, height: 130 };
}

function getFileName({ pathname }) {
  const [file] = pathname.split("/").slice(-1);
  try {
    return decodeURIComponent(file)
      .replace(/\.\w{2,4}$/, "")
      .replace(/[_+]+/g, " ");
  } catch {
    return "";
  }
}

/** Liens d'une chanson, `[{ u: adresse, n: nom }]` ; les anciennes n'en ont qu'un, dans `link`. */
export function listSongLinks(song) {
  if (song.links?.length) return song.links;
  return song.link ? [{ u: song.link }] : [];
}

/** Premier lien qui s'écoute dans l'appli : ni vidéo YouTube, ni service de musique. */
export const findPlayableLink = (links) =>
  links.find(({ u: url }) => {
    const { kind = EXTERNAL, site } = describeLink(url) || {};
    return kind !== EXTERNAL && site !== YOUTUBE;
  });

/** Complète une adresse tapée sans « https:// ». */
export const completeLink = (text) => (/^https?:/i.test(text) ? text : `https://${text}`);

export function getLinkIcon(link) {
  const { kind, site } = describeLink(link) || {};
  if (site === YOUTUBE) return "🎬";
  if (Object.values(MUSIC_SERVICES).includes(site)) return "🎧";
  return kind === EXTERNAL ? "🔗" : "▶";
}
