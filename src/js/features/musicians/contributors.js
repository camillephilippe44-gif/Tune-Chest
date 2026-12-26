/**
 * Meilleurs contributeurs : ceux qui ont corrigé le plus de partitions dans leur catalogue visible.
 * On ne voit que les catalogues de ses amis : le classement est donc entre soi et ses amis.
 */
import { getFullName, getMyId } from "../../bridges/common.js";
import { render } from "./templates.js";

const MEDALS = ["🥇", "🥈", "🥉"];
const MAX_ROWS = 5;

/** `[{ musician, count, rank }]`, du plus grand nombre au plus petit ; à égalité, le même rang. */
export function rankContributors(musicians) {
  const ranked = musicians
    .map((musician) => ({ musician, count: Number(musician.corrected) || 0 }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
  return ranked.map((entry) => ({
    ...entry,
    rank: ranked.findIndex(({ count }) => count === entry.count),
  }));
}

export const isBestContributor = (musicians, userId) =>
  rankContributors(musicians).some(
    ({ musician, rank }) => rank === 0 && musician.user_id === userId,
  );

export function createContributors(musicians) {
  const { content, refs } = render("contributors");
  const entries = rankContributors(musicians).slice(0, MAX_ROWS);
  if (entries.length) refs.empty.remove();
  refs.list.append(...entries.map(createRow));
  return content;
}

function createRow({ musician, count, rank }) {
  const { row, ...refs } = render("contributor").refs;
  const { user_id: userId, pseudo } = musician;
  refs.medal.textContent = MEDALS[rank] || `${rank + 1}.`;
  refs.name.textContent = pseudo || getFullName(userId) || "?";
  if (userId !== getMyId()) refs.me.remove();
  if (rank > 0) refs.best.remove();
  refs.count.textContent = describeCorrections(count);
  return row;
}

export const describeCorrections = (count) =>
  count > 1 ? `${count} partitions corrigées` : `${count} partition corrigée`;
