/** Un titre à écouter : lecture, air trouvé, et « je le connais » ou non. */
import { askText, displayTitle, playTunes, stopPlayback } from "../../../bridges/common.js";
import { togglePlayback } from "../../../bridges/tune.js";
import { getAnswer, saveAnswer } from "./answers.js";
import { findCandidates } from "./search.js";
import { render } from "../templates.js";

const SEARCHING = "recherche…";
const NOT_FOUND = "pas trouvé dans les bases";

/**
 * Rend `{ row, show }` ; `show({ records, index })` une fois l'air cherché. `onAdd` : « ＋ »
 * ajoute l'air tout de suite, à la place de « je le connais » ou non.
 */
export function createRow(line, onAnswer, onAdd = null) {
  const { row, ...refs } = render("missing-tune").refs;
  let found = { records: [], index: 0 };
  refs.title.textContent = displayTitle(line.title);
  refs.details.textContent = SEARCHING;
  refs.play.addEventListener("click", () =>
    togglePlayback(refs.play, "■", () => playTunes([found.records[found.index].abc])),
  );
  refs.next.addEventListener("click", () => {
    const index = (found.index + 1) % found.records.length;
    // La réponse portait sur l'autre air.
    saveAnswer(line.id, { pick: found.records[index].k, known: undefined });
    show({ ...found, index });
    onAnswer();
  });
  refs.search.addEventListener("click", searchOther);
  if (onAdd) {
    refs.no.remove();
    refs.yes.textContent = "＋";
    refs.yes.title = "Ajouter à Mes morceaux";
    refs.yes.ariaLabel = refs.yes.title;
  }
  refs.yes.addEventListener("click", () =>
    onAdd ? onAdd(found.records[found.index]) : answer(true),
  );
  refs.no.addEventListener("click", () => answer(false));
  drawAnswer();
  return { row, show };

  /** Retoucher la même réponse l'enlève. */
  function answer(isKnown) {
    const known = getAnswer(line.id).known === isKnown ? undefined : isKnown;
    saveAnswer(line.id, { known, pick: found.records[found.index]?.k });
    drawAnswer();
    onAnswer();
  }

  async function searchOther() {
    const text = await askText("Sous quel autre titre le chercher ?", line.title);
    const query = text?.trim();
    if (!query) return;
    saveAnswer(line.id, { query, pick: undefined, known: undefined });
    refs.details.textContent = SEARCHING;
    show(await findCandidates(line));
    onAnswer();
  }

  function show(newFound) {
    stopPlayback();
    found = newFound;
    const { records, index } = found;
    const record = records[index];
    refs.details.textContent = record ? describe(record, line) : NOT_FOUND;
    refs.play.disabled = !record;
    refs.yes.disabled = !record;
    refs.next.hidden = records.length < 2;
    refs.next.textContent = `Autre air (${index + 1}/${records.length}) ›`;
    drawAnswer();
  }

  function drawAnswer() {
    const { known } = getAnswer(line.id);
    if (onAdd) return;
    refs.yes.setAttribute("aria-pressed", known === true);
    refs.no.setAttribute("aria-pressed", known === false);
    row.classList.toggle("is-unknown", known === false);
  }
}

/** « reel · G maj », et le titre de l'air trouvé s'il n'est pas celui du programme. */
function describe({ title, rhythm, key }, line) {
  const name = displayTitle(title);
  const isOtherName = name.toLowerCase() !== displayTitle(line.title).toLowerCase();
  return [isOtherName && name, rhythm, key].filter(Boolean).join(" · ");
}
