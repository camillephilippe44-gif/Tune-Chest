/**
 * Lignes des comptes. Une ligne retirée reste enregistrée, marquée `x: { by, at }` : elle ne compte
 * plus, et chaque membre peut la remettre.
 */
import { createId, getMyPseudo } from "../../../bridges/sharing.js";

export const isActive = ({ x: removal }) => !removal;
export const listActive = (records = []) => records.filter(isActive);

/** Les plus récentes d'abord. */
export const sortByDay = (records) =>
  [...records].sort((a, b) =>
    `${b.d || ""}${b.at || ""}`.localeCompare(`${a.d || ""}${a.at || ""}`),
  );

export const createRecord = (values) => ({
  id: createId(),
  at: new Date().toISOString(),
  by: getMyPseudo() || "",
  ...values,
});

/** Remplace les valeurs d'une ligne ; une valeur vide est retirée. */
export function changeRecord(record, values) {
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined || value === "" || value === null) delete record[name];
    else record[name] = value;
  }
}

export function removeRecord(record) {
  record.x = { by: getMyPseudo() || "", at: new Date().toISOString() };
}
export function restoreRecord(record) {
  delete record.x;
}
