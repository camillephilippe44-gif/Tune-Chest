/** Boutons de la fenêtre d'un frais, d'après les réglages du groupe : tarifs et types de frais. */
import { translate } from "../../../bridges/common.js";
import { mountChoice } from "../choice.js";
import { listRates, listTypeNames } from "../settings/settings.js";
import { render } from "../templates.js";
import { formatRate } from "./money.js";

/** `usedRate` : tarif du trajet qu'on modifie. */
export function mountRates(row, band, usedRate, onChoose) {
  const rates = listRates(band, usedRate);
  for (const { id, n: name, r: rate } of rates) {
    const { content, refs } = render("rate-choice");
    refs.choose.dataset.choice = id;
    refs.name.textContent = name;
    refs.price.textContent = formatRate(rate);
    row.append(content);
  }
  const chosen = rates.find(({ r }) => r === usedRate) || rates[0];
  const choice = mountChoice(row, chosen.id, onChoose);
  return { getValue: () => rates.find(({ id }) => id === choice.getValue()).r };
}

/** Toucher un type l'écrit dans le commentaire, devant ce qui y est déjà. */
export function mountTypes(list, band, comment) {
  const names = listTypeNames(band).map(translate);
  for (const name of names) {
    const { content, refs } = render("type-choice");
    refs.choose.textContent = name;
    refs.choose.addEventListener("click", () => {
      const written = comment.value.trim();
      comment.value = !written || names.includes(written) ? name : `${name} · ${written}`;
    });
    list.append(content);
  }
}
