/** Écrit un titre aussi gros que possible dans sa place, qui ne change jamais de hauteur. */
import { setCssVariables } from "../dom.js";

/** Essayées dans l'ordre : d'abord sans couper le nom d'un morceau, puis en le coupant. */
const WHOLE_NAMES = [15, 14, 13, 12];
const CUT_NAMES = [14, 13, 12, 11, 10];

const observer = globalThis.ResizeObserver && new ResizeObserver(fitAll);

/** `holder` : la place du titre. Le titre est réajusté quand sa largeur change. */
export const keepTitleFitted = (holder) => observer?.observe(holder);

function fitAll(entries) {
  for (const { target } of entries) if (target.isConnected && target.clientWidth) fit(target);
}

function fit(holder) {
  const isFitting = (size, areCut) => {
    holder.classList.toggle("is-cut", areCut);
    setCssVariables(holder, { "--title-size": `${size}px` });
    const { scrollHeight, clientHeight, scrollWidth, clientWidth } = holder;
    return scrollHeight <= clientHeight && scrollWidth <= clientWidth;
  };
  if (WHOLE_NAMES.some((size) => isFitting(size, false))) return;
  CUT_NAMES.some((size) => isFitting(size, true));
}
