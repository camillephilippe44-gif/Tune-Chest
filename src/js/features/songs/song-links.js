/** Liens d'une chanson : en ouvrir un, le nommer, en ajouter, en retirer. */
import { saveData, translate } from "../../shared/legacy.js";
import { openLink } from "../../shared/legacy-songs.js";
import { describeLink, getLinkIcon } from "../../shared/links.js";
import { getLinks } from "./library.js";
import { render } from "./templates.js";

export function fillLinks(container, song) {
  const links = getLinks(song);
  const redraw = () => fillLinks(container, song);
  container.replaceChildren(
    ...links.map((link) => createLink(link, song, links, redraw)),
    createNewLink(song, links, redraw),
  );
}

function setLinks(song, links) {
  if (links.length) song.links = links;
  else delete song.links;
  delete song.link;
  saveData();
}

function createLink(link, song, links, redraw) {
  const { content, refs } = render("song-link");
  refs.open.textContent = getLinkIcon(link.u);
  refs.open.addEventListener("click", () => openLink(link.u, link.n || song.title));
  refs.name.value = link.n || "";
  refs.name.placeholder = describeLink(link.u)?.site ?? link.u;
  refs.name.addEventListener("input", () => {
    const name = refs.name.value.trim();
    if (name) link.n = name;
    else delete link.n;
    setLinks(song, links);
  });
  refs.remove.addEventListener("click", () => {
    setLinks(
      song,
      links.filter((other) => other !== link),
    );
    redraw();
  });
  return content;
}

function createNewLink(song, links, redraw) {
  const { content, refs } = render("new-link");
  refs.add.addEventListener("click", add);
  refs.address.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    add();
  });
  return content;

  function add() {
    const address = refs.address.value.trim();
    if (!address) {
      refs.address.focus();
      return;
    }
    const url = /^https?:/i.test(address) ? address : `https://${address}`;
    if (!describeLink(url)) {
      refs.problem.textContent = translate(
        "Ce n’est pas un lien valable : copie l’adresse complète.",
      );
      return;
    }
    setLinks(song, [...links, { u: url }]);
    redraw();
  }
}
