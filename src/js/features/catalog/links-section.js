/** Rubrique « Écouter » d'un morceau. Un lien : `{ u: adresse, n: nom, c: chaîne, fav, from }`. */
import {
  askText,
  confirmAction,
  displayTitle,
  notify,
  saveData,
  toast,
} from "../../bridges/common.js";
import { createAttachments, practiseOnline } from "../../bridges/tune.js";
import { describeLink, YOUTUBE } from "../../shared/links.js";
import { fillFriendLinks } from "./friend-links.js";
import { findLinkAuthors } from "./link-authors.js";
import { createLinkLabel, createSiteIcon } from "./link-label.js";
import { openLink } from "./open-link.js";
import { PLATFORMS, describeSite, findFavoritePlatform } from "./platforms.js";
import { redrawList } from "./redraw.js";
import { render } from "./templates.js";

const MAX_NAME_LENGTH = 40;

export function createLinksSection(tune) {
  const { content, refs } = render("links");
  const links = tune.links ?? [];
  const favorite = links.find(({ fav }) => fav);
  setTimeout(() => findLinkAuthors(tune), 0);

  fillFavorite(refs.favorite, favorite);
  fillSearch(refs, tune, Boolean(favorite));
  if (!links.length) refs.linksTitle.remove();
  const sorted = [...links].sort((a, b) => Number(Boolean(b.fav)) - Number(Boolean(a.fav)));
  refs.links.replaceWith(...sorted.map((link) => createLink(tune, link)));
  refs.showFriends.before(createAttachments(tune));
  fillFriendLinks(refs, tune);
  fillInput(refs, tune);
  return content;
}

function fillFavorite(button, favorite) {
  if (!favorite) {
    button.remove();
    return;
  }
  button.append(...createLinkLabel(favorite), favorite.n ? ` · ${favorite.n}` : "");
  button.addEventListener("click", () => openLink(favorite.u));
}

/** La plateforme préférée a son grand bouton ; les autres sont en bas de la rubrique. */
function fillSearch(refs, tune, hasFavoriteLink) {
  const query = [displayTitle(tune.title), tune.rhythm !== "?" && tune.rhythm]
    .filter(Boolean)
    .join(" ");
  const search = ({ getSearchUrl }) => openLink(getSearchUrl(query, displayTitle(tune.title)));
  const preferred = findFavoritePlatform();

  if (preferred) {
    refs.searchFavorite.classList.toggle("p", !hasFavoriteLink);
    refs.searchFavorite.append(
      createSiteIcon(preferred.domain, preferred.emoji),
      ` Chercher sur ${preferred.name}`,
    );
    refs.searchFavorite.addEventListener("click", () => search(preferred));
    refs.tip.remove();
  } else {
    refs.searchFavorite.remove();
  }
  refs.searchTitle.textContent = `${preferred ? "Ou chercher" : "Chercher"} « ${query} » sur`;
  for (const platform of PLATFORMS) {
    if (platform === preferred) continue;
    const { button, detail } = render("platform").refs;
    button.prepend(createSiteIcon(platform.domain, platform.emoji), ` ${platform.name}`);
    if (platform.detail) detail.textContent = ` · ${platform.detail}`;
    else detail.remove();
    button.addEventListener("click", () => search(platform));
    refs.platforms.append(button);
  }
}

function createLink(tune, link) {
  const { content, refs } = render("link");
  refs.open.classList.toggle("p", Boolean(link.fav));
  refs.mark.replaceWith(link.fav ? "★ " : "▶ ", ...createLinkLabel(link));
  if (link.n) refs.name.textContent = `· ${link.n}`;
  if (link.n) refs.name.before(" ");
  else refs.name.remove();
  if (link.from) refs.from.textContent = ` · de ${link.from}`;
  else refs.from.remove();
  refs.open.addEventListener("click", () => openLink(link.u));

  const { site, source } = describeLink(link.u) || {};
  if (site === YOUTUBE && source) {
    const name = [displayTitle(tune.title), link.n || link.c].filter(Boolean).join(" · ");
    refs.practise.addEventListener("click", () => practiseOnline(link.u, name));
  } else refs.practise.remove();

  refs.favorite.textContent = link.fav ? "★" : "☆";
  refs.favorite.title = link.fav ? "Retirer de ma version préférée" : "Ma version préférée";
  refs.favorite.classList.toggle("is-chosen", Boolean(link.fav));
  refs.favorite.addEventListener("click", () => toggleFavorite(tune, link));
  refs.rename.addEventListener("click", () => renameLink(link));
  refs.remove.addEventListener("click", () => removeLink(tune, link));
  return content;
}

function toggleFavorite(tune, link) {
  const isFavorite = !link.fav;
  for (const other of tune.links) delete other.fav;
  if (isFavorite) link.fav = 1;
  saveData();
  redrawList();
}

async function renameLink(link) {
  const answer = await askText("Nom de cette version (groupe, album…) :", link.n || "");
  if (answer === null) return;
  const name = answer.trim().slice(0, MAX_NAME_LENGTH);
  if (name) link.n = name;
  else delete link.n;
  saveData();
  redrawList();
}

async function removeLink(tune, link) {
  if (!(await confirmAction("Retirer ce lien ?"))) return;
  tune.links = tune.links.filter((other) => other !== link);
  saveData();
  redrawList();
}

function fillInput({ input, add, paste }, tune) {
  add.addEventListener("click", () => addLink(tune, input.value));
  if (!navigator.clipboard?.readText) {
    paste.remove();
    return;
  }
  paste.addEventListener("click", async () => {
    try {
      input.value = await navigator.clipboard.readText();
    } catch {
      notify("Impossible de lire le presse-papiers : colle le lien dans le champ.");
      return;
    }
    addLink(tune, input.value);
  });
}

/** Le texte partagé par une appli contient parfois une phrase autour du lien. */
function addLink(tune, text) {
  const [url] = /https?:\/\/\S+/.exec(text) ?? [];
  if (!url) {
    notify("Colle un lien qui commence par https://");
    return;
  }
  tune.links ??= [];
  if (tune.links.some(({ u }) => u === url)) {
    notify("Ce lien est déjà enregistré.");
    return;
  }
  tune.links.push({ u: url, a: Date.now() });
  saveData();
  redrawList();
  const { emoji, name } = describeSite(url);
  toast("🎧 Lien enregistré", `${emoji} ${name}`);
}
