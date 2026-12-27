/** Tonalité de chaque partie, quand le morceau en change en cours de route. */
import { addOptions } from "../../shared/dom.js";
import { writeKeys } from "../../shared/music/abc-fields.js";
import { isPanelOpen, togglePanel } from "./card-state.js";
import { changePartKey, splitKey } from "./keys.js";
import { KEY_NOTES, MODES } from "./labels.js";
import { redrawList } from "./redraw.js";
import { render } from "./templates.js";

const PANEL = "keys";
const MIN_PARTS = 2;
const toOption = (value) => ({ value, label: value });

export function fillPartKeys(refs, tune, apply) {
  if (!tune.pk && !isPanelOpen(PANEL, tune)) {
    refs.partKeysTitle.remove();
    refs.partKeys.remove();
    refs.addKey.addEventListener("click", () => {
      togglePanel(PANEL, tune);
      redrawList();
    });
    return;
  }
  refs.addKeyRow.remove();
  const rows = Array.from({ length: countParts(tune) - 1 }, (_, index) =>
    createPartKey(tune, index + 1, apply),
  );
  refs.partKeys.replaceWith(...rows);
}

/** Une deuxième tonalité suppose au moins deux parties. */
const countParts = ({ parts }) => Math.max(MIN_PARTS, Number(parts) || 0);

function createPartKey(tune, index, apply) {
  const { content, refs } = render("part-key");
  const key = tune.pk?.[index] || "";
  const { mode } = splitKey(key);
  const tonic = key.split(" ")[0];
  refs.part.textContent = `Partie ${index + 1}`;
  addOptions(refs.tonic, [{ value: "", label: "= partie 1" }, ...listNotes(tonic).map(toOption)]);
  addOptions(refs.mode, MODES.map(toOption));
  refs.tonic.value = tonic;
  refs.mode.value = mode;
  refs.mode.disabled = !key;

  const change = (newKey) =>
    apply(() => {
      const keys = changePartKey(tune.pk, index, newKey);
      if (keys) Object.assign(tune, { pk: keys, parts: countParts(tune) });
      else delete tune.pk;
      writeKeys(tune);
    });
  refs.tonic.addEventListener("change", () => {
    const note = refs.tonic.value;
    const scale = key ? mode : splitKey(tune.key).mode;
    change(note && `${note} ${scale}`);
  });
  refs.mode.addEventListener("change", () => change(`${tonic} ${refs.mode.value}`));
  return content;
}

/** La note actuelle est toujours proposée, même si elle est inhabituelle (« G# »). */
const listNotes = (tonic) =>
  !tonic || KEY_NOTES.includes(tonic) ? KEY_NOTES : [...KEY_NOTES, tonic];
