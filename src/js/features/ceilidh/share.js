/** Envoi d'un programme : une suite par figure remplie. */
import { notify } from "../../bridges/common.js";
import { openShareWindow } from "../../bridges/sharing.js";
import { listFigureTunes } from "./model/programs.js";

export function shareProgram(program) {
  const { name, sets } = program;
  const figures = sets.flatMap((set) =>
    set.figs.map((figure, index) => ({ set, figure, number: index + 1 })),
  );
  const filled = figures.filter(({ figure }) => figure.items.length);
  const tunes = [...new Set(filled.flatMap(({ figure }) => listFigureTunes(figure)))];
  if (!tunes.length) {
    notify("Programme vide.");
    return;
  }
  const toSet = ({ set, figure, number }) => {
    const isNamed = sets.length > 1 || set.name !== name;
    const { r: rhythm, bars, items } = figure;
    return {
      name: `${name}${isNamed ? ` · ${set.name}` : ""} · Fig. ${number} (${rhythm}, ${bars} mes.)`,
      ids: items.filter(({ id }) => id != null).map(({ id }) => String(id)),
      ctx: [],
    };
  };
  openShareWindow({ tunes, sets: filled.map(toSet), label: name });
}
