/** Fenêtre d'un frais : un trajet, dont les kilomètres se calculent, ou un autre achat. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { getMyPseudo } from "../../../bridges/sharing.js";
import { getCurrentDay } from "../agenda/events.js";
import { mountChoice } from "../choice.js";
import { listPseudos } from "../members.js";
import { render } from "../templates.js";
import {
  computeTripCost,
  findMusician,
  listMusicians,
  listRecentPlaces,
  OTHER,
  TRIP,
} from "./expenses.js";
import { mountRates, mountTypes } from "./expense-choices.js";
import { formatAmount, parseAmount, toField } from "./money.js";
import { fillEventChoice, openForm } from "./parts.js";
import { changeRecord, createRecord } from "./records.js";
import { mountTrip } from "./trip-fields.js";

/** Modifie `expense`, ou en crée un ; `eventId` : date de l'agenda déjà choisie. */
export function openExpenseEditor(band, expense, { eventId }, refresh) {
  const { refs } = render("expense-editor");
  const names = listMusicians(band, listPseudos(band));
  if (expense && !names.includes(expense.w)) names.push(expense.w);
  addOptions(
    refs.who,
    names.map((name) => ({ value: name, label: name })),
  );
  selectValue(refs.who, expense?.w || getMyPseudo());
  fillEventChoice(refs.event, band, expense?.ev || eventId);
  refs.day.value = expense?.d || getCurrentDay();
  refs.comment.value = expense?.n || "";
  refs.amount.value = expense?.k === OTHER ? toField(expense.c) : "";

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
  refs.event.addEventListener("change", useEvent);
  if (eventId) useEvent();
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
  function useEvent() {
    const event = band.ev.find(({ id }) => id === refs.event.value);
    if (!event) return;
    refs.day.value = event.d;
    if (event.lieu && !trip.getValues().to) trip.suggestArrival(event.lieu);
  }

  function showKind(chosen) {
    refs.trip.hidden = chosen !== TRIP;
    refs.other.hidden = chosen !== OTHER;
  }

  function showCost() {
    const { km } = trip.getValues();
    const cost = km > 0 ? computeTripCost(km, rate.getValue()) : 0;
    refs.cost.textContent = formatAmount(cost);
  }

  function read() {
    const common = {
      k: kind.getValue(),
      w: refs.who.value,
      d: refs.day.value,
      ev: refs.event.value,
      n: refs.comment.value.trim(),
    };
    if (!common.w) return "Choisis le musicien.";
    if (!common.d) return "Choisis la date.";
    if (common.k === OTHER) {
      const amount = parseAmount(refs.amount.value);
      if (!amount) return "Écris le montant.";
      const noTrip = { fm: null, to: null, rt: null, km: null, r: null };
      return { ...common, ...noTrip, c: amount };
    }
    const { from, to, isReturn, km } = trip.getValues();
    if (!(km > 0)) return "Écris les kilomètres.";
    const centsPerKm = rate.getValue();
    const cost = computeTripCost(km, centsPerKm);
    return { ...common, fm: from, to, rt: isReturn ? 1 : null, km, r: centsPerKm, c: cost };
  }
}

/** Retient le départ habituel d'un musicien. */
function saveHome(band, name, place) {
  if (!place) return;
  const musician = findMusician(band, name);
  if (musician) musician.dep = place;
  else band.mus.push({ id: name, dep: place });
}
