/** Qui présente un titre de setlist (`who`), ou `en` : enchaîné sans s'arrêter. Calcul pur. */
const CHAINED = "↳ Enchaîner";

/** « Rémi », « ↳ Enchaîner » ou « ↳ Enchaîner + Rémi ». */
export const describeWho = ({ who, en: isChained }) =>
  [isChained && CHAINED, who?.trim()].filter(Boolean).join(" + ");
