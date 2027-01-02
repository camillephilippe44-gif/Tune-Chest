/** Un morceau du répertoire d'un groupe : qui le joue, sa partition, le copier ou le retirer. */
import { copyToOwnTunes } from "../../bridges/band.js";
import { getMusicianFirstName } from "../../bridges/band-names.js";
import { displayTitle, getTunes, saveData, stopPlayback, toast } from "../../bridges/common.js";
import { renderPlayableScore } from "../../bridges/tune.js";
import { setTextOrRemove } from "../../shared/dom.js";
import { playScores } from "./play-scores.js";
import { describeTune } from "./figure-card.js";
import { removeFromRepertoire } from "./model/group-repertoires.js";
import { isSameTune } from "./model/repeats.js";
import { render } from "./templates.js";

/** Rend `{ content, drawScore }` ; la partition se dessine une fois la carte affichée. */
export function createGroupTuneCard(repertoire, tune, { isOpen, onToggle, onChange }) {
  const { content, refs } = render("group-tune");
  refs.title.textContent = displayTitle(tune.title);
  refs.details.textContent = `${tune.rhythm} · ${describeTune(tune, { hidesTag: true })}`;
  const players = (tune.w || []).map(getMusicianFirstName).join(", ");
  setTextOrRemove(refs.players, players && `🎵 ${players}`);
  refs.head.setAttribute("aria-expanded", isOpen);
  refs.head.addEventListener("click", () => {
    stopPlayback();
    onToggle();
  });
  refs.play.addEventListener("click", () => playScores(refs.play, tune.abc ? [tune.abc] : []));
  if (!isOpen) {
    refs.body.remove();
    return { content, drawScore() {} };
  }
  if (getTunes().some((own) => isSameTune(own, tune))) refs.copy.remove();
  refs.copy.addEventListener("click", () => {
    const { w: musicians, ...copy } = tune;
    copyToOwnTunes(copy, repertoire.name);
    onChange();
  });
  refs.remove.addEventListener("click", () => {
    removeFromRepertoire(repertoire, tune);
    saveData();
    onChange();
    toast("Retiré du répertoire du groupe", displayTitle(tune.title));
  });
  return { content, drawScore: () => drawScore(refs.score, tune) };
}

function drawScore(element, { abc }) {
  if (!abc) {
    element.remove();
    return;
  }
  try {
    renderPlayableScore(element, abc);
  } catch (error) {
    console.warn("Partition illisible", error);
  }
}
