/** Carte « Créer la partition » : écrit les notes entendues, à corriger dans l'éditeur. */
import { openVersionEditor } from "../../../shared/legacy-recorder.js";
import { parseAbc } from "../../../shared/legacy-search.js";
import {
  askText,
  displayTitle,
  getTunes,
  notify,
  playTunes,
  refreshNavigation,
  saveData,
  toast,
} from "../../../shared/legacy.js";
import { MODE_SHIFTS, parseKey } from "../../../shared/music/keys.js";
import { recognition, stopTranscription } from "../state.js";
import { render } from "../templates.js";
import { writeAbc } from "./abc.js";

const MODES = ["maj", "min", "dor", "mix"];
const SCROLL_DELAY_MS = 60;

/** Rend `{ content, open }` ; `open()` écrit la partition et la montre. */
export function createTranscription(notes) {
  const { content, refs } = render("transcription");
  const { card } = refs;
  const write = () => refs.score.replaceChildren(createScore(notes));
  refs.create.addEventListener("click", write);
  return {
    content,
    open() {
      write();
      setTimeout(
        () => card.scrollIntoView({ block: "start", behavior: "smooth" }),
        SCROLL_DELAY_MS,
      );
    },
  };
}

function createScore(notes) {
  const { content, refs } = render("transcribed-score");
  refs.abc.value = writeAbc(notes, {
    rhythm: recognition.rhythm || undefined,
    key: readChosenKey(recognition.key),
  });
  refs.play.addEventListener("click", () => playTunes([refs.abc.value]));
  refs.correct.addEventListener("click", () => correct(refs.abc.value));
  return content;
}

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
  stopTranscription();
  notify(`📝 « ${tune.title} » est enregistré en brouillon.`);
  toast("📝 Brouillon enregistré", `${tune.title} · Mes morceaux → Brouillons`);
}
