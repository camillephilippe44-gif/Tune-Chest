/** Cherche la chaîne d'une vidéo, pour afficher « Benoît Volant » plutôt que « YouTube ». */
import { saveData } from "../../bridges/common.js";
import { findChannelName, isYouTube } from "./platforms.js";
import { redrawList } from "./redraw.js";

const SERVICES = [
  "https://www.youtube.com/oembed?format=json&url=",
  "https://noembed.com/embed?url=",
];

const asked = new Set();

/** Dans un lien, `c` est la chaîne trouvée et `cx` note qu'il n'y en a pas. */
export function findLinkAuthors(tune) {
  for (const link of tune.links ?? []) {
    if (link.c || link.cx || asked.has(link.u) || !isYouTube(link.u)) continue;
    asked.add(link.u);
    fetchAuthor(link.u).then((author) => {
      if (author) link.c = author;
      else link.cx = 1;
      saveData();
      redrawList();
    });
  }
}

async function fetchAuthor(url) {
  for (const service of SERVICES) {
    try {
      const response = await fetch(service + encodeURIComponent(url));
      if (!response.ok) continue;
      const { author_name: name, author_url: channelUrl } = await response.json();
      if (name) return findChannelName(channelUrl) || name;
    } catch (error) {
      console.warn("Auteur de la vidéo introuvable", error);
    }
  }
  return "";
}
