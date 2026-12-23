/** Icône et nom d'un lien d'écoute. */
import { describeSite, isYouTube } from "./platforms.js";
import { render } from "./templates.js";

/** Rend `[icône, " ", nom]`. Le nom est celui de la chaîne, si on la connaît. */
export function createLinkLabel({ u: url, c: channel }) {
  const { name, emoji, domain } = describeSite(url);
  return [createSiteIcon(domain, emoji), ` ${channel && isYouTube(url) ? channel : name}`];
}

/** L'emoji remplace l'icône quand elle ne se charge pas, par exemple hors ligne. */
export function createSiteIcon(domain, emoji) {
  if (!domain) return emoji;
  const { icon } = render("site-icon").refs;
  icon.src = `https://icons.duckduckgo.com/ip3/${domain}.ico`;
  icon.addEventListener("error", () => icon.replaceWith(emoji));
  return icon;
}
