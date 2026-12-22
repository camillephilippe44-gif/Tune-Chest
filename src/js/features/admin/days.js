/** Jours au format du serveur, dans le fuseau de l'appareil : « 2026-12-22 ». */

export function toDay(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Les `count` derniers jours, aujourd'hui compris, du plus ancien au plus récent. */
export function listLastDays(count, today) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (count - 1 - index));
    return toDay(date);
  });
}
