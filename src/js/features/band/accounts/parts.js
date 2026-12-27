/** Petits morceaux communs aux écrans des comptes : lignes, listes de choix, suppression. */
import { openDialog, addOptions, selectValue } from "../../../shared/dom.js";
import {
  confirmAction,
  formatShortDay,
  toastWarning,
  translate,
  saveData,
} from "../../../bridges/common.js";
import { CONCERT, describeEventType, listEvents, getCurrentDay } from "../agenda/events.js";
import { render } from "../templates.js";
import { formatAmount } from "./money.js";
import { listActive, removeRecord } from "./records.js";

/** Ligne d'une liste ; toucher la ligne appelle `onOpen`. */
export function createLine({ title, details = [], amount, onOpen }) {
  const { content, refs } = render("account-line");
  refs.title.textContent = title;
  refs.details.textContent = details.filter(Boolean).join(" · ");
  if (amount == null) refs.amount.remove();
  else {
    refs.amount.textContent = formatAmount(amount);
    refs.amount.classList.toggle("is-negative", amount < 0);
  }
  refs.line.addEventListener("click", onOpen);
  return content;
}

/** L'année est écrite dès que ce n'est plus celle en cours. */
export function formatRecordDay({ d: day }) {
  if (!day) return "";
  const year = day.slice(0, 4);
  return year === getCurrentDay().slice(0, 4)
    ? formatShortDay(day)
    : `${formatShortDay(day)} ${year}`;
}

export function describeEvent(event) {
  const name = event.ti || event.lieu || describeEventType(event).replace(/^\S+\s/, "");
  return `${formatRecordDay(event)} · ${name}`;
}

/** À quoi se rattache un frais, d'après `createLinkReader` ; vide pour un trajet sans lien. */
export function describeLink({ event, name, day }) {
  if (event) return `${event.ty === CONCERT ? "🎤" : "🎶"} ${describeEvent(event)}`;
  if (day) return "";
  return `📎 ${translate(name || "Autres frais")}`;
}

/** Dates de l'agenda : les plus proches d'aujourd'hui d'abord, passées comprises. */
export function fillEventChoice(select, band, eventId) {
  const { upcoming, past } = listEvents(band.ev, getCurrentDay());
  const events = [...upcoming.slice(0, 1), ...past, ...upcoming.slice(1)];
  addOptions(
    select,
    events.map((event) => ({ value: event.id, label: describeEvent(event) })),
  );
  selectValue(select, eventId);
}

export function fillReserveChoice(select, band, reserveId) {
  addOptions(
    select,
    listActive(band.res).map(({ id, n: name }) => ({ value: id, label: name })),
  );
  selectValue(select, reserveId);
}

/**
 * Fenêtre d'une ligne : boutons Fermer, Enregistrer et Supprimer communs à toutes.
 * `read` rend les valeurs à enregistrer, ou un texte qui dit ce qui manque.
 */
export function openForm(refs, { record, onSave, read, refresh }) {
  const close = openDialog(refs.dialog);
  refs.close.addEventListener("click", close);
  const finish = () => {
    saveData();
    close();
    refresh();
  };
  refs.save.addEventListener("click", () => {
    const values = read();
    if (typeof values === "string") {
      toastWarning(values);
      return;
    }
    onSave(values);
    finish();
  });
  if (!record) refs.remove.remove();
  refs.remove.addEventListener("click", async () => {
    if (!(await confirmAction("Retirer cette ligne ? Chaque membre pourra la remettre."))) return;
    removeRecord(record);
    finish();
  });
  return close;
}
