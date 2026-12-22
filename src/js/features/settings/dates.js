/** Date et heure courtes : 22/12/2026 14:05. */
export const formatDateTime = (date) =>
  new Date(date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
