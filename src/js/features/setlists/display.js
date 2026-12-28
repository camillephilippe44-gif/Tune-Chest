/** Ce que la page d'une setlist montre, au choix de chacun et gardé sur l'appareil. */
import { selectValue } from "../../shared/dom.js";
import { readSetting, writeSetting } from "../../shared/storage.js";
import { canUseCapoInSetlist } from "../../bridges/setlists.js";

const STORAGE_KEY = "tc_slfs";
/** Pour un set : le premier morceau seulement, ou tous sur une seule ligne. Sinon, tous. */
export const FIRST_TUNE = "first";
export const ONE_LINE = "line";

/** `key` : tonalités affichées ; `capo` : capos affichés ; `names` : noms des morceaux. */
export const shown = readSetting(STORAGE_KEY, {});

/** Menu et boutons `names`, `keys` et `capos`. Rend la fonction qui les remet à jour. */
export function mountDisplay(refs, setlist, onChange) {
  const change = (name, value) => {
    shown[name] = value;
    writeSetting(STORAGE_KEY, shown);
    show();
    onChange();
  };
  const buttons = { key: refs.keys, capo: refs.capos };
  if (!canUseCapoInSetlist(setlist)) {
    refs.capos.remove();
    delete buttons.capo;
  }
  for (const [name, button] of Object.entries(buttons)) {
    button.addEventListener("click", () => change(name, shown[name] ? 0 : 1));
  }
  refs.names.addEventListener("change", () => change("names", refs.names.value));
  show();
  return show;

  function show() {
    selectValue(refs.names, shown.names);
    for (const [name, button] of Object.entries(buttons)) {
      button.classList.toggle("on", Boolean(shown[name]));
      button.ariaPressed = String(Boolean(shown[name]));
    }
  }
}
