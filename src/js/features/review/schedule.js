/**
 * Révision espacée : quels morceaux rejouer, et quand. Logique pure, sans écran ni stockage.
 *
 * Un morceau en apprentissage revient souvent (1, 1, 2, 2, 3, 5, 8 puis 13 jours).
 * Un morceau connu revient quand on ne l'a pas joué depuis `settings.age` jours, selon son niveau.
 *
 * `tune.rv` = `{ n: révisions réussies, l: date de la dernière }` (format enregistré et synchronisé).
 */
export const DAY_MS = 24 * 60 * 60 * 1000;
export const DEFAULT_SETTINGS = { n: 6, age: 21 };
const LEARNING_INTERVALS = [1, 1, 2, 2, 3, 5, 8, 13];
const MAX_LOG_DAYS = 60;

/** Numéro du jour, à l'heure locale. */
export function dayNumber(timestamp) {
  const offsetMs = new Date(timestamp).getTimezoneOffset() * 60 * 1000;
  return Math.floor((timestamp - offsetMs) / DAY_MS);
}

/** Suivi par la révision : à apprendre, ou connu (niveau 1 et plus) ; jamais un brouillon. */
export function isTracked(tune) {
  if (tune.draft || tune.priv0) return false;
  return Boolean(tune.learn) || levelOf(tune) >= 1;
}

/** Date à laquelle rejouer le morceau. `startedAt` : premier jour d'utilisation de la révision. */
export function dueDate(tune, { settings, startedAt, now }) {
  const review = tune.rv || {};
  const successes = review.n || 0;
  if (tune.learn || (successes && successes < LEARNING_INTERVALS.length)) {
    if (!review.l) return now;
    const step = Math.min(successes, LEARNING_INTERVALS.length - 1);
    return review.l + LEARNING_INTERVALS[step] * DAY_MS;
  }
  const interval = settings.age * levelFactor(levelOf(tune));
  if (review.l) return review.l + interval * DAY_MS;
  // Jamais révisé : on étale les morceaux connus, pour ne pas tous les proposer le même jour.
  const start = Math.max(tune.added || 0, startedAt || now);
  const spread = Math.max(1, Math.round(interval * 2));
  return start + (hashId(tune.id) % spread) * DAY_MS;
}

const levelOf = (tune) => Number(tune.lvl) || 0;

function levelFactor(level) {
  if (level >= 3) return 1.4;
  return level === 1 ? 0.6 : 1;
}

function hashId(id) {
  let hash = 0;
  for (const character of String(id)) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return hash;
}

/**
 * Choisit les morceaux d'une séance : la moitié en apprentissage au plus, puis les connus,
 * puis de quoi compléter. `anyDate` : même ceux qui ne sont pas encore à rejouer.
 */
export function pickSession(tunes, context, anyDate = false) {
  const { settings, now } = context;
  const candidates = tunes
    .filter(isTracked)
    .map((tune) => ({ tune, due: dueDate(tune, context) }))
    .filter(({ due }) => anyDate || due <= now + DAY_MS / 2)
    .sort((a, b) => a.due - b.due)
    .map(({ tune }) => tune);
  const learning = candidates.filter((tune) => tune.learn).slice(0, Math.ceil(settings.n / 2));
  const known = candidates.filter((tune) => !tune.learn);
  const picked = [...learning, ...known].slice(0, settings.n);
  const others = candidates.filter((tune) => !picked.includes(tune));
  return [...picked, ...others].slice(0, settings.n);
}

export const countDue = (tunes, context) =>
  tunes.filter((tune) => isTracked(tune) && dueDate(tune, context) <= context.now).length;

/** Nouvel état de révision après une réponse. Raté : deux crans de moins, à rejouer très vite. */
export function answerReview(review, isSuccess, now) {
  const successes = review.n || 0;
  if (isSuccess) return { ...review, n: successes + 1, l: now };
  return { ...review, n: Math.max(0, successes - 2), l: now - DAY_MS / 2 };
}

/** Ajoute un morceau joué au journal `{ jour: nombre }`, limité aux derniers jours joués. */
export function logPlayedTune(log, today) {
  const updated = { ...log, [today]: (log[today] || 0) + 1 };
  const recentDays = Object.keys(updated)
    .sort((a, b) => b - a)
    .slice(0, MAX_LOG_DAYS);
  return Object.fromEntries(recentDays.map((day) => [day, updated[day]]));
}

/** Nombre de jours de suite avec au moins un morceau joué ; aujourd'hui peut encore être vide. */
export function countStreak(log, today) {
  let day = log[today] ? today : today - 1;
  let streak = 0;
  while (log[day]) {
    streak += 1;
    day -= 1;
  }
  return streak;
}

/** Pourquoi ce morceau est proposé. */
export function explainReview(tune, now) {
  const review = tune.rv || {};
  if (tune.learn) {
    const rank = review.n ? `${review.n + 1}e révision` : "première fois";
    return `📚 en apprentissage · ${rank}`;
  }
  if (!review.l) return "pas encore révisé ici";
  const days = Math.round((now - review.l) / DAY_MS);
  return `pas joué depuis ${days} jour${days > 1 ? "s" : ""}`;
}
