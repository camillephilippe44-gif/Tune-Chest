/** Fenêtre d'un frais : un trajet, dont les kilomètres se calculent, ou un autre achat. */
import { getFirstName } from "../first-names.js";
import { addOptions, selectValue } from "../../../shared/dom.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { getCurrentDay } from "../agenda/events.js";
import { mountChoice } from "../../../shared/choice.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";
import {
  computeTripCost,
  findMusician,
  listMusicians,
  listRecentPlaces,
  OTHER,
  REFUND,
  TRIP,
} from "./expenses.js";
import { mountRates, mountTypes } from "./expense-choices.js";
import { formatAmount, parseAmount, toField } from "./money.js";
import { openForm } from "./parts.js";
import { mountPurpose } from "./purpose-field.js";
import { changeRecord, createRecord } from "./records.js";
import { mountTrip } from "./trip-fields.js";

/** Modifie `expense`, ou en crée un ; `eventId` : date de l'agenda déjà choisie. */
export function openExpenseEditor(band, expense, { eventId }, refresh) {
  const { refs } = render("expense-editor");
  const names = listMusicians(band, listPseudos(band));
  if (expense && !names.includes(expense.w)) names.push(expense.w);
  addOptions(
    refs.who,
    names.map((name) => ({ value: name, label: getFirstName(name) })),
  );
  selectValue(refs.who, expense?.w || getMyPseudo());
  refs.day.value = expense?.d || getCurrentDay();
  refs.comment.value = expense?.n || "";
  refs.amount.value = isAmount(expense) ? toField(readAmount(expense)) : "";

  const getHome = () => findMusician(band, refs.who.value)?.dep;
  const trip = mountTrip(refs, {
    from: expense?.fm || (expense ? null : getHome()),
    to: expense?.to,
    isReturn: expense ? Boolean(expense.rt) : true,
    km: expense?.km,
    recentPlaces: listRecentPlaces(band),
    onChange: showCost,
  });
  const rate = mountRates(refs.rate, band, expense?.r, showCost);
  mountTypes(refs.types, band, refs.comment);
  const kind = mountChoice(refs.kind, expense?.k || TRIP, showKind);
  refs.who.addEventListener("change", () => {
    if (!expense) trip.setFrom(getHome());
  });
  const purpose = mountPurpose(refs, band, {
    eventId: expense?.ev || eventId,
    theme: expense?.th,
    getSuggestion: () => ({ d: refs.day.value, lieu: trip.getValues().to?.n }),
    onChange: useEvent,
  });
  refs.day.addEventListener("change", () => purpose.suggestForDay(refs.day.value));
  if (eventId) useEvent(purpose.getEvent());
  else if (!expense) purpose.suggestForDay(refs.day.value);
  showKind(kind.getValue());
  showCost();

  openForm(refs, {
    record: expense,
    refresh,
    read,
    onSave(values) {
      if (values.k === TRIP && refs.isHome.checked) saveHome(band, values.w, values.fm);
      if (expense) changeRecord(expense, values);
      else band.fr.push(createRecord(values));
    },
  });

  /** La date et le lieu viennent de l'agenda. */
  function useEvent(event) {
    if (!event) return;
    refs.day.value = event.d;
    const arrival = event.adr || event.lieu;
    if (arrival && !trip.getValues().to) trip.suggestArrival(arrival);
  }

  function showKind(chosen) {
    refs.trip.hidden = chosen !== TRIP;
    refs.other.hidden = chosen === TRIP;
    refs.types.hidden = chosen !== OTHER;
    refs.refundHelp.hidden = chosen !== REFUND;
  }

  function showCost() {
    const { km } = trip.getValues();
    const cost = km > 0 ? computeTripCost(km, rate.getValue() || 0) : 0;
    refs.cost.textContent = formatAmount(cost);
  }

  function read() {
    const common = {
      k: kind.getValue(),
      w: refs.who.value,
      d: refs.day.value,
      ...purpose.getValues(),
      n: refs.comment.value.trim(),
    };
    if (!common.w) return "Choisis le musicien.";
    if (!common.d) return "Choisis la date.";
    if (common.k !== TRIP) {
      const amount = parseAmount(refs.amount.value);
      if (!amount) return "Écris le montant.";
      const noTrip = { fm: null, to: null, rt: null, km: null, r: null };
      const cost = common.k === REFUND ? -Math.abs(amount) : amount;
      return { ...common, ...noTrip, c: cost };
    }
    const { from, to, isReturn, km } = trip.getValues();
    if (!(km > 0)) return "Écris les kilomètres.";
    const centsPerKm = rate.getValue();
    if (!centsPerKm) return "Écris le tarif au kilomètre de ton groupe.";
    const cost = computeTripCost(km, centsPerKm);
    return { ...common, fm: from, to, rt: isReturn ? 1 : null, km, r: centsPerKm, c: cost };
  }
}

const isAmount = (expense) => Boolean(expense) && expense.k !== TRIP;
/** Une somme reçue s'écrit sans signe. */
const readAmount = ({ k: kind, c: amount }) => (kind === REFUND ? -amount : amount);

/** Retient le départ habituel d'un musicien. */
function saveHome(band, name, place) {
  if (!place) return;
  const musician = findMusician(band, name);
  if (musician) musician.dep = place;
  else band.mus.push({ id: name, dep: place });
}
