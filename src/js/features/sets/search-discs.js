/** Artistes et disques qui portent le nom cherché : ils ouvrent la discographie. */
import { setCssVariables } from "../../shared/dom.js";
import { normalizeTitle } from "../../shared/legacy.js";
import { loadDiscs, openDiscs } from "../../shared/legacy-sets.js";
import { getDraft } from "./draft.js";
import { createResultsTitle } from "./found-tune.js";
import { isLongEnough, isStillWanted } from "./search-session.js";
import { render } from "./templates.js";

const MAX_RESULTS = 4;
const ARTIST_COLOR = "#7a4fd0";
const DISC_COLOR = "#2e7d9e";

export async function drawDiscResults(container) {
  const text = getDraft().search.text.trim();
  if (!isLongEnough(text)) {
    container.replaceChildren();
    return;
  }
  const discs = await readDiscs();
  if (!isStillWanted(container, text)) return;
  const buttons = [...findArtists(discs, text), ...findDiscs(discs, text)];
  container.replaceChildren(...buttons);
  if (!buttons.length) return;
  container.prepend(createResultsTitle({ label: "🎤 Artistes et 💿 disques" }));
}

/** Liste de `{ key, artist, title }`, vide tant que la base n'est pas téléchargée. */
async function readDiscs() {
  try {
    const discs = await loadDiscs();
    return [...discs].map(([key, { a: artist, al: title }]) => ({ key, artist, title }));
  } catch {
    return [];
  }
}

const matches = (name, text) => name && normalizeTitle(name).includes(normalizeTitle(text));

function findArtists(discs, text) {
  const counts = new Map();
  for (const { artist } of discs) {
    if (matches(artist, text)) counts.set(artist, (counts.get(artist) || 0) + 1);
  }
  return [...counts].slice(0, MAX_RESULTS).map(([artist, count]) =>
    createButton({
      icon: "🎤",
      name: artist,
      detail: `${count} disque${count > 1 ? "s" : ""}`,
      color: ARTIST_COLOR,
      onClick: () => openDiscs({ artist }),
    }),
  );
}

const findDiscs = (discs, text) =>
  discs
    .filter(({ title }) => matches(title, text))
    .slice(0, MAX_RESULTS)
    .map(({ key, artist, title }) =>
      createButton({
        icon: "💿",
        name: title,
        detail: artist || "?",
        color: DISC_COLOR,
        onClick: () => openDiscs({ artist, discKey: key }),
      }),
    );

function createButton({ icon, name, detail, color, onClick }) {
  const { button, ...refs } = render("disc").refs;
  setCssVariables(button, { "--rc": color });
  refs.icon.textContent = icon;
  refs.name.textContent = name;
  refs.detail.textContent = `· ${detail}`;
  button.addEventListener("click", onClick);
  return button;
}
