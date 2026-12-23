/** Liens que les amis ont gardés pour le même morceau. */
import { createAvatar } from "../../shared/avatar/avatar.js";
import { saveData, toast } from "../../shared/legacy.js";
import { fetchFriendCatalogs, isSameTune } from "../../shared/legacy-tune.js";
import { createLinkLabel } from "./link-label.js";
import { openLink } from "./open-link.js";
import { describeSite } from "./platforms.js";
import { redrawList } from "./redraw.js";
import { render } from "./templates.js";

const AVATAR_SIZE = 28;

/** Par morceau : `{ isOpen, message, links }`. `message` : recherche en cours ou erreur. */
const results = new Map();

export function fillFriendLinks({ showFriends, friends }, tune) {
  const result = results.get(String(tune.id));
  showFriends.textContent = `👥 Liens de mes amis ${result?.isOpen ? "▴" : "▾"}`;
  showFriends.addEventListener("click", () => toggleFriendLinks(tune));
  friends.replaceWith(...(result?.isOpen ? createResult(result, tune) : []));
}

function toggleFriendLinks(tune) {
  const id = String(tune.id);
  const result = results.get(id);
  if (result?.isOpen || result?.links) result.isOpen = !result.isOpen;
  else searchFriendLinks(tune, id);
  redrawList();
}

async function searchFriendLinks(tune, id) {
  results.set(id, { isOpen: true, message: "Recherche chez tes amis…" });
  try {
    results.set(id, { isOpen: true, links: collectLinks(await fetchFriendCatalogs(), tune) });
  } catch (error) {
    const message = error?.message || "Impossible de joindre tes amis.";
    results.set(id, { isOpen: true, message });
  }
  redrawList();
}

/** Chaque adresse une seule fois, avec le premier ami qui l'a gardée. */
function collectLinks(catalogs, tune) {
  const links = new Map();
  for (const { tunes, ...friend } of catalogs) {
    const found = tunes.filter((other) => isSameTune(tune, other));
    for (const link of found.flatMap((other) => other.links || [])) {
      if (link?.u && !links.has(link.u)) links.set(link.u, { ...link, friend });
    }
  }
  return [...links.values()];
}

function createResult({ message, links }, tune) {
  if (message) return [createMessage(message)];
  if (links.length) return links.map((link) => createFriendLink(link, tune));
  return [createMessage("Aucun de tes amis n’a encore enregistré de lien pour ce morceau.")];
}

function createMessage(text) {
  const { content, refs } = render("message");
  refs.text.textContent = text;
  refs.text.classList.add("tune-links-message");
  return content;
}

function createFriendLink(link, tune) {
  const { content, refs } = render("friend-link");
  const { userId, pseudo, name } = link.friend;
  refs.row.prepend(createAvatar(userId, pseudo, AVATAR_SIZE));
  refs.name.append(link.fav ? "★ " : "", ...createLinkLabel(link), link.n ? ` · ${link.n}` : "");
  refs.friend.textContent = `· ${name}`;
  refs.open.addEventListener("click", () => openLink(link.u));
  const isKept = tune.links?.some(({ u }) => u === link.u);
  (isKept ? refs.keep : refs.kept).remove();
  refs.keep.addEventListener("click", () => keepLink(tune, link));
  return content;
}

function keepLink(tune, { u, n, c, friend }) {
  tune.links ??= [];
  const kept = { u, a: Date.now(), from: friend.name };
  if (n) kept.n = n;
  if (c) kept.c = c;
  tune.links.push(kept);
  saveData();
  redrawList();
  const { emoji, name } = describeSite(u);
  toast("🎧 Lien gardé", `${emoji} ${name}`);
}
