/** Rubriques de l'aide visibles par cette personne. */
import { hasSeveralApps } from "../../bridges/access.js";
import { canUseBandSpace, canUseTeachingSpace, getHelpSections } from "../../bridges/common.js";

/** Articles montrés seulement dans l'appli dont ils parlent. */
const RESTRICTED_TITLES = [
  {
    pattern: /^(Les trois applis|The three apps)/,
    isAllowed: hasSeveralApps,
  },
  {
    pattern: /^(ReelMate Band|Répertoire du groupe|Band repertoire)/,
    isAllowed: canUseBandSpace,
  },
  { pattern: /^ReelMate Teach/, isAllowed: canUseTeachingSpace },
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
