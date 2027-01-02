/** Boutons de la fenêtre d'un frais, d'après les réglages du groupe : tarifs et types de frais. */
import { saveData, translate } from "../../../bridges/common.js";
import { mountChoice } from "../../../shared/choice.js";
import { listRates, listTypeNames, parseRate, saveFirstRate } from "../settings/settings.js";
import { render } from "../templates.js";
import { formatRate, getCurrencySymbol } from "./money.js";

/**
 * `usedRate` : tarif du trajet qu'on modifie. Sans aucun tarif, le groupe écrit le sien ici : il est
 * gardé pour les trajets suivants. `getValue` rend alors `null` tant qu'il n'est pas écrit.
 */
export function mountRates(row, band, usedRate, onChoose) {
  const rates = listRates(band, usedRate);
  if (!rates.length) return mountFirstRate(row, band, onChoose);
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

function mountFirstRate(row, band, onChange) {
  const { content, refs } = render("first-rate");
  refs.unit.textContent = `${getCurrencySymbol()}/km`;
  let rate = null;
  refs.rate.addEventListener("input", () => {
    rate = parseRate(refs.rate.value);
    onChange();
  });
  refs.rate.addEventListener("change", () => {
    if (!rate) return;
    saveFirstRate(band, rate);
    saveData();
  });
  row.replaceWith(content);
  return { getValue: () => rate };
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
