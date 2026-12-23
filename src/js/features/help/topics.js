/** Rubriques de l'aide visibles par cette personne. */
import { canUseBandSpace, canUseTeachingSpace, getHelpSections } from "../../bridges/common.js";

/** Articles réservés à ceux qui ont accès à l'espace dont ils parlent. */
const RESTRICTED_TITLES = [
  {
    pattern: /^(Les trois espaces|The three spaces)/,
    isAllowed: () => canUseBandSpace() || canUseTeachingSpace(),
  },
  {
    pattern: /^(Espace Groupe|Répertoire du groupe|Band (space|repertoire))/,
    isAllowed: canUseBandSpace,
  },
  { pattern: /^(Espace Enseignement|Teaching space)/, isAllowed: canUseTeachingSpace },
];

const isVisible = ({ title }) =>
  RESTRICTED_TITLES.every(({ pattern, isAllowed }) => !pattern.test(title) || isAllowed());

/** `[{ id, label, articles: [{ id, title, keywords, body, sectionLabel }] }]` */
export function getVisibleSections() {
  return getHelpSections().map((section) => {
    const label = `${section.icon} ${section.name}`;
    const articles = section.articles
      .filter(isVisible)
      .map((article, index) => ({ ...article, id: section.id + index, sectionLabel: label }));
    return { id: section.id, label, articles };
  });
}
