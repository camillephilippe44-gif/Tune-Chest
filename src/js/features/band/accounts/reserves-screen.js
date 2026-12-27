/** Comptes → Réserves : l'argent du groupe, chez chaque musicien et sur chaque compte. */
import { formatAmount } from "./money.js";
import { createLine } from "./parts.js";
import { listActive } from "./records.js";
import { openReserveEditor } from "./reserve-editor.js";
import { computeBalance, sumReserves } from "./treasury.js";
import { formatTimeAgo } from "../../../shared/dates.js";
import { createMessage, render } from "../templates.js";

const ICONS = { l: "💶", q: "🧾", c: "🏦" };
const NO_RESERVE =
  "Aucune réserve. Exemples : la caisse des concerts, l’argent chez un musicien, le compte PayPal.";

export function createReserves(band, refresh) {
  const { content, refs } = render("reserves");
  const reserves = listActive(band.res);
  refs.add.addEventListener("click", () => openReserveEditor(band, null, refresh));
  refs.total.textContent = formatAmount(sumReserves(band));
  if (!reserves.length) refs.totalLine.remove();
  refs.reserves.append(
    ...(reserves.length
      ? reserves.map((reserve) => createReserve(band, reserve, refresh))
      : [createMessage(NO_RESERVE)]),
  );
  return content;
}

function createReserve(band, reserve, refresh) {
  const { k: kind, n: name, w: holder, nb: checkCount, at } = reserve;
  return createLine({
    title: `${ICONS[kind]} ${name}`,
    details: [
      holder && `chez ${holder}`,
      checkCount && `${checkCount} chèques`,
      `compté ${formatTimeAgo(at)}`,
    ],
    amount: computeBalance(band, reserve),
    onOpen: () => openReserveEditor(band, reserve, refresh),
  });
}
