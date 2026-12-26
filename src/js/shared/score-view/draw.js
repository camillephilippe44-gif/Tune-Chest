/** Dessine une partition avec abcjs (chargé par index.html), et la complète. */
import { alignChords } from "../../bridges/scores.js";
import { rememberDrawnScore } from "./drawn-scores.js";
import { drawOptionalNotes } from "./optional-notes.js";
import { drawOrnaments } from "./ornaments.js";
import { applyScoreView } from "./view-mode.js";

/** Partitions où toucher une note lance la lecture à partir d'elle. L'éditeur a son propre geste. */
const CLICKABLE = ".clickable-score";
const PART_NAMES = /\nP:/;
const WRITTEN_CHORDS = /"[A-G][^"]*"/;
const PART_NAME_FONT = "Helvetica 15 bold";
/** Un ornement écrit après la note — `(B {c})` — reçoit une seule liaison, pas une seconde. */
const GRACE_BEFORE_SLUR_END = /\{[^}]*\}\)/;
const GRACE_SLURS_OPTION = "%%graceslurs";

/** `target` : élément, identifiant, ou « * » pour lire la partition sans la dessiner. */
export function renderAbc(target, abc, options = {}) {
  const tunes = ABCJS.renderAbc(target, withoutSecondSlur(abc), completeOptions(abc, options));
  const element = typeof target === "string" ? document.getElementById(target) : target;
  if (element) improve(element, { visual: tunes[0], abc, options });
  return tunes;
}

function completeOptions(abc, options) {
  const complete = { ...options };
  if (PART_NAMES.test(abc)) complete.format = { partsfont: PART_NAME_FONT, ...options.format };
  if (WRITTEN_CHORDS.test(abc)) complete.add_classes = true;
  return complete;
}

function withoutSecondSlur(abc) {
  const isConcerned = GRACE_BEFORE_SLUR_END.test(abc) && !abc.includes(GRACE_SLURS_OPTION);
  return isConcerned ? `${abc.trimEnd()}\n${GRACE_SLURS_OPTION} 0\n` : abc;
}

/** Un détail qui échoue ne doit pas empêcher de lire la partition. */
function improve(element, { visual, abc, options }) {
  const isEdited = options.clickListener || element.classList.contains("editor-paper");
  const steps = [
    () => WRITTEN_CHORDS.test(abc) && alignChords(element),
    () => drawOrnaments(element),
    () => drawOptionalNotes(element, visual, abc),
    () => !isEdited && visual && offerView(element, visual, abc),
  ];
  for (const step of steps) {
    try {
      step();
    } catch (error) {
      console.warn("Partition laissée telle quelle", error);
    }
  }
}

/** Texte ou portée, et lecture à partir de la note touchée. */
function offerView(element, visual, abc) {
  rememberDrawnScore(element, { visual, abc });
  element.classList.add("abcvE");
  element.classList.toggle("clkp", element.matches(CLICKABLE));
  applyScoreView(element);
}
