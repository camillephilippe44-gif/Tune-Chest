/** Partition écrite d'après les notes entendues, à corriger dans l'éditeur. */
import { openVersionEditor } from "../../../bridges/recorder.js";
import { parseAbc } from "../../../bridges/search.js";
import {
  askText,
  displayTitle,
  getTunes,
  notify,
  playTunes,
  refreshNavigation,
  renderScore,
  saveData,
  toast,
} from "../../../bridges/common.js";
import { MODE_SHIFTS, parseKey } from "../../../shared/music/keys.js";
import { recognition, UNKNOWN } from "../state.js";
import { render } from "../templates.js";
import { transcribe } from "./abc.js";
import { getMeter } from "./meters.js";

const MODES = ["maj", "min", "dor", "mix"];
const FEWEST_NOTES = 6;

/** Rend `{ content, afterShown }` ; `afterShown()` dessine la partition, une fois à l'écran. */
export function createTranscription({ notes }) {
  if (notes.length < FEWEST_NOTES)
    return { content: render("too-few-notes").content, afterShown() {} };
  const { content, refs } = render("transcription");
  const isKnown = recognition.rhythm !== UNKNOWN;
  let written = null;

  const write = (firstPosition) => {
    written = transcribe(notes, {
      rhythm: isKnown ? recognition.rhythm : undefined,
      key: readChosenKey(recognition.key),
      firstPosition,
    });
    renderScore(refs.score, removeTitle(written.abc));
  };
  const moveBars = (step) => {
    const { length } = getMeter(written.rhythm);
    write((written.firstPosition - step + length) % length);
  };
  refs.summary.textContent = `${notes.length} notes entendues`;
  refs.left.addEventListener("click", () => moveBars(-1));
  refs.right.addEventListener("click", () => moveBars(1));
  refs.play.addEventListener("click", () => playTunes([written.abc]));
  refs.correct.addEventListener("click", () => correct(written.abc));
  return {
    content,
    afterShown() {
      write();
      refs.card.scrollIntoView({ block: "start", behavior: "smooth" });
    },
  };
}

const removeTitle = (abc) => abc.replace(/^T:.*\n/m, "");

/** « E dor » → `{ note: 4, mode: "dor" }` ; rien si la tonalité est à deviner. */
function readChosenKey(key) {
  const parsed = parseKey(key);
  return parsed
    ? { note: parsed.note, mode: MODES.find((mode) => MODE_SHIFTS[mode] === parsed.shift) }
    : undefined;
}

async function correct(abc) {
  const title = ((await askText("Titre du morceau ?", "")) || "").trim();
  if (!title) return;
  const titled = abc.replace(/^T:.*$/m, () => `T:${title}`);
  openVersionEditor(title, titled, (corrected) => saveDraft(title, corrected));
}

function saveDraft(title, abc) {
  const [tune] = parseAbc(abc);
  if (!tune) {
    notify("Partition invalide.");
    return;
  }
  Object.assign(tune, { title: displayTitle(title), added: Date.now(), draft: 1 });
  getTunes().push(tune);
  saveData();
  refreshNavigation();
  notify(`📝 « ${tune.title} » est enregistré en brouillon.`);
  toast("📝 Brouillon enregistré", `${tune.title} · Mes morceaux → Brouillons`);
}
