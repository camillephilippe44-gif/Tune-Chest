/** Popularité d'un morceau : nombre de carnets de membres de The Session où il est. */
const MUST_KNOW = 1500;
const WELL_KNOWN = 500;
const RARE = 120;

export function getPopularityIcon(tunebooks) {
  if (tunebooks >= MUST_KNOW) return "🔥";
  return tunebooks >= WELL_KNOWN ? "⭐" : "📒";
}

export function describePopularity(tunebooks) {
  const text = `${getPopularityIcon(tunebooks)} Dans ${tunebooks} carnets de membres de The Session`;
  if (tunebooks >= MUST_KNOW) return `${text} : un incontournable des sessions`;
  return tunebooks < RARE ? `${text} : un air plutôt rare` : text;
}
