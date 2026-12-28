/**
 * Ce qui précède un titre de setlist : `en` enchaîné sans s'arrêter, `who` qui présente, `io`
 * présentation sur l'intro. Calcul pur.
 */
const CHAINED = "↳ Enchaîner";
const ON_INTRO = "Présentation sur l’intro";

/** « Rémi », « ↳ Enchaîner » ou « ↳ Enchaîner + Rémi + Présentation sur l’intro ». */
export const describeWho = ({ who, en: isChained, io: isOnIntro }) =>
  [isChained && CHAINED, who?.trim(), isOnIntro && ON_INTRO].filter(Boolean).join(" + ");
