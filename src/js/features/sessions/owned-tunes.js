/** Ce que j'ai déjà parmi les morceaux d'une session, et le morceau déplié d'une liste. */
import { levelSymbol, normalizeTitle } from "../../shared/legacy.js";
import { importTunes, indexOwnTunes } from "../../shared/legacy-sessions.js";
import { renderPlayableScore, togglePlayback } from "../../shared/legacy-tune.js";
import { playWrittenScore } from "../../shared/legacy-musicians.js";
import { createNote, render } from "./templates.js";

/** Rend une fonction : pour un titre, mon morceau de ce titre, ou rien. */
export function createOwnTuneFinder() {
  const ownTunes = indexOwnTunes();
  return (title) => ownTunes.get(normalizeTitle(title));
}

/** « ✓ chez toi ♪♪ » ou « 📚 à apprendre chez toi » */
export function createOwnedTag({ learn, lvl: level }) {
  const { owned } = render("owned").refs;
  const symbol = level > 0 ? ` ${levelSymbol(level)}` : "";
  owned.textContent = learn ? "📚 à apprendre chez toi" : `✓ chez toi${symbol}`;
  return owned;
}

/** Rend `{ content, buttons }` : on peut ajouter des boutons à la suite. */
export function createOpenTune(tune, { importLabel, owner }) {
  const { content, refs } = render("open-tune");
  // La partition se dessine à la largeur de la page : il faut d'abord qu'elle y soit.
  requestAnimationFrame(() => drawScore(refs.score, tune));
  refs.play.addEventListener("click", () => {
    if (tune.abc) togglePlayback(refs.play, "■ Stop", () => playWrittenScore(tune.abc));
  });
  refs.import.textContent = importLabel;
  refs.import.addEventListener("click", () => importTunes([tune], [], owner));
  return { content, buttons: refs.buttons };
}

function drawScore(element, { abc }) {
  if (!element.isConnected) return;
  if (!abc) {
    element.replaceChildren(createNote("Pas de partition."));
    return;
  }
  try {
    renderPlayableScore(element, abc);
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}
