/** Programmes à montrer tout de suite, et anciens céilís, repliés dans la liste. Calcul pur. */
const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Date(2000, month, 1).toLocaleDateString("fr", { month: "long" }),
);
const DATE_IN_NAME = new RegExp(`(\\d{1,2})(?:er)?\\s+(${MONTHS.join("|")})\\s+(\\d{4})`, "i");

/** « 2027-01-10 » : la date choisie, sinon celle écrite dans le nom ; vide si aucune. */
export function getProgramDay({ day, name }) {
  if (day) return day;
  const match = DATE_IN_NAME.exec(String(name || "").normalize("NFC"));
  if (!match) return "";
  const [, number, month, year] = match;
  const place = MONTHS.indexOf(month.toLowerCase()) + 1;
  return [year, place, number].map((part) => String(part).padStart(2, "0")).join("-");
}

/** Daté d'aujourd'hui ou plus tard ; sans date, on ne sait pas. */
export const isUpcoming = (program, today) => getProgramDay(program) >= today;

/** À venir ou, sans date, envoyé aux musiciens et pas encore validé. */
function isCurrent(program, today) {
  const day = getProgramDay(program);
  if (day) return day >= today;
  return Boolean(program.sh && program.sent && !program.ok);
}

/** `programs` : du plus récent au plus ancien ; le premier reste toujours visible. */
export function splitPrograms(programs, today) {
  const isShown = (program, index) => index === 0 || isCurrent(program, today);
  return {
    current: programs.filter(isShown),
    past: programs.filter((program, index) => !isShown(program, index)),
  };
}
