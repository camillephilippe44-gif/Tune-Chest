/** Tonalité de chaque partie, quand le morceau en change en cours de route. */
import { addOptions } from "../../shared/dom.js";
import { changePartKey, splitKey } from "./keys.js";
import { KEY_NOTES, MODES } from "./labels.js";
import { render } from "./templates.js";

const toOption = (value) => ({ value, label: value });

export function fillPartKeys({ partKeys, partKeysTitle }, tune, apply) {
  const count = Number(tune.parts) || 0;
  if (count < 2) partKeysTitle.remove();
  const rows = Array.from({ length: Math.max(0, count - 1) }, (_, index) =>
    createPartKey(tune, index + 1, apply),
  );
  partKeys.replaceWith(...rows);
}

function createPartKey(tune, index, apply) {
  const { content, refs } = render("part-key");
  const key = tune.pk?.[index] || "";
  const { mode } = splitKey(key);
  const tonic = key.split(" ")[0];
  refs.part.textContent = `Partie ${index + 1}`;
  addOptions(refs.tonic, [{ value: "", label: "= partie 1" }, ...KEY_NOTES.map(toOption)]);
  addOptions(refs.mode, MODES.map(toOption));
  refs.tonic.value = tonic;
  refs.mode.value = mode;
  refs.mode.disabled = !key;

  const change = (newKey) =>
    apply(() => {
      const keys = changePartKey(tune.pk, index, newKey);
      if (keys) tune.pk = keys;
      else delete tune.pk;
    });
  refs.tonic.addEventListener("change", () => {
    const note = refs.tonic.value;
    const scale = key ? mode : splitKey(tune.key).mode;
    change(note && `${note} ${scale}`);
  });
  refs.mode.addEventListener("change", () => change(`${tonic} ${refs.mode.value}`));
  return content;
}
