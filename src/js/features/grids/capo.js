/** Capodastre d'une grille : les accords enregistrés sont ceux qu'on entend. */
import { addOptions } from "../../shared/dom.js";

/** `describe(capo)` écrit chaque choix. */
export function fillCapos(select, lastCapo, describe) {
  const capos = Array.from({ length: lastCapo + 1 }, (_, capo) => capo);
  addOptions(
    select,
    capos.map((capo) => ({ value: capo, label: describe(capo) })),
  );
}

export function setCapo(grid, value) {
  const capo = Number(value);
  if (capo) grid.capo = capo;
  else delete grid.capo;
}
