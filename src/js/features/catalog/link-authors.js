/** Cherche la chaîne d'une vidéo, pour afficher « Benoît Volant » plutôt que « YouTube ». */
import { saveData } from "../../bridges/common.js";
import { fetchAbout } from "../../shared/youtube/about.js";
import { findChannelName, isYouTube } from "./platforms.js";
import { redrawList } from "./redraw.js";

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
  const { author, channelUrl } = await fetchAbout(url);
  return author && (findChannelName(channelUrl) || author);
}
