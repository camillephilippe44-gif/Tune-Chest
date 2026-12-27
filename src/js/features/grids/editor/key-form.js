/** Nombre de parties du morceau, et tonalité de chacune. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { saveData, toast } from "../../../bridges/common.js";
import { listModes, listTonics } from "../../../bridges/grids.js";
import { writeKeys } from "../../../shared/music/abc-fields.js";
import { getKeyLabel } from "../../../shared/music/tune-keys.js";
import { render } from "../templates.js";
import { preferences } from "./preferences.js";
import { getPartKey, setPartKey, UNKNOWN_KEY } from "../model/part-keys.js";

const MAX_PARTS = 6;
const DEFAULT_MODE = "maj";

export function mountKeyForm(refs, tune, onChange) {
  refs.key.open = preferences.isKeyOpen;
  refs.key.addEventListener("toggle", () => {
    preferences.isKeyOpen = refs.key.open;
  });
  const draw = () => {
    refs.keyLabel.textContent = getKeyLabel(tune);
    const partCount = Number(tune.parts) || 0;
    const parts = Array.from({ length: Math.max(1, partCount) }, (_, part) => part);
    refs.keyRows.replaceChildren(
      createPartCount(partCount),
      ...parts.map((part) => createKeyRow(part, partCount)),
    );
  };
  const change = () => {
    writeKeys(tune);
    saveData();
    draw();
    onChange();
    toast("🔑 Tonalité mise à jour", getKeyLabel(tune));
  };
  draw();

  function createPartCount(partCount) {
    const counts = Array.from({ length: MAX_PARTS }, (_, index) => index + 1);
    const select = createSelect("Parties", [
      { value: "", label: UNKNOWN_KEY },
      ...counts.map((count) => ({ value: count, label: count })),
    ]);
    selectValue(select, partCount || "");
    select.addEventListener("change", () => {
      tune.parts = Number(select.value);
      change();
    });
    return createRow("Parties", [select]);
  }

  function createKeyRow(part, partCount) {
    const isFirst = part === 0;
    const { tonic, mode } = getPartKey(tune, part);
    const name = isFirst && partCount < 2 ? "Tonalité" : `Partie ${part + 1}`;
    const tonics = createSelect(name, [
      { value: "", label: isFirst ? "—" : "= partie 1" },
      ...listTonics().map((value) => ({ value, label: value })),
    ]);
    const modes = createSelect(
      `${name} : mode`,
      listModes().map((value) => ({ value, label: value })),
    );
    selectValue(tonics, tonic);
    modes.value = mode || DEFAULT_MODE;
    modes.hidden = !isFirst && !tonic;
    tonics.addEventListener("change", () => {
      setPartKey(tune, part, { tonic: tonics.value, mode });
      change();
    });
    modes.addEventListener("change", () => {
      setPartKey(tune, part, { tonic, mode: modes.value });
      change();
    });
    return createRow(name, [tonics, modes]);
  }
}

function createSelect(name, options) {
  const select = document.createElement("select");
  select.ariaLabel = name;
  addOptions(select, options);
  return select;
}

function createRow(text, selects) {
  const { row, label } = render("key-row").refs;
  label.textContent = text;
  row.append(...selects);
  return row;
}
