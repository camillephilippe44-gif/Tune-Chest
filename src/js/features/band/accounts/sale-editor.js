/** Fenêtre d'une vente : ce qui est parti (vendu ou donné), et l'argent reçu par chaque moyen. */
import { getCurrentDay } from "../agenda/events.js";
import { render } from "../templates.js";
import { formatAmount, parseAmount, toField, addUp } from "./money.js";
import { fillEventChoice, fillReserveChoice, openForm } from "./parts.js";
import { changeRecord, createRecord, isActive, listActive } from "./records.js";
import { getTypeIcon } from "./sales-screen.js";
import { computeListPrice, isPack, PAYMENTS } from "./treasury.js";

export function openSaleEditor(band, sale, { eventId }, refresh) {
  const { refs } = render("sale-editor");
  refs.name.value = sale?.n || "";
  refs.day.value = sale?.d || getCurrentDay();
  fillEventChoice(refs.event, band, sale?.ev || eventId);
  refs.event.addEventListener("change", useEvent);
  if (!sale) useEvent();

  const quantities = { ...sale?.q };
  // Un article retiré depuis reste visible dans ses anciennes ventes.
  const products = band.prd.filter((product) => isActive(product) || quantities[product.id]);
  refs.products.append(...products.map(createQuantity));
  if (!products.some(isPack)) refs.packHelp.remove();
  const previous = sale?.to || findLastReserves(band);
  const payments = [];
  for (const payment of PAYMENTS) payments.push(createPayment(payment));
  showTotals();

  openForm(refs, { record: sale, refresh, read, onSave: save });

  function useEvent() {
    const event = band.ev.find(({ id }) => id === refs.event.value);
    if (!event) return;
    refs.day.value = event.d;
    if (!refs.name.value) refs.name.value = event.ti || event.lieu || "";
  }

  function createQuantity(product) {
    const { content, refs: row } = render("sale-quantity");
    row.name.textContent = `${getTypeIcon(product)} ${product.n}`;
    const show = () => {
      row.count.textContent = quantities[product.id] || 0;
    };
    const add = (step) => {
      quantities[product.id] = Math.max(0, (quantities[product.id] || 0) + step);
      show();
      showTotals();
    };
    row.less.addEventListener("click", () => add(-1));
    row.more.addEventListener("click", () => add(1));
    show();
    return content;
  }

  function createPayment([payment, name]) {
    const { content, refs: row } = render("sale-payment");
    row.name.textContent = name;
    row.amount.value = toField(sale?.m?.[payment]);
    row.amount.addEventListener("input", showTotals);
    fillReserveChoice(row.reserve, band, previous[payment]);
    if (!listActive(band.res).length) row.reserve.hidden = true;
    refs.payments.append(content);
    return { payment, amount: row.amount, reserve: row.reserve };
  }

  function showTotals() {
    refs.listPrice.textContent = formatAmount(computeListPrice(products, quantities));
    const received = payments.map(({ amount }) => parseAmount(amount.value));
    refs.received.textContent = formatAmount(addUp(received));
  }

  function read() {
    if (!refs.day.value) return "Choisis la date.";
    const amounts = {};
    const reserves = {};
    for (const { payment, amount, reserve } of payments) {
      if (!amount.value.trim()) continue;
      const cents = parseAmount(amount.value);
      if (cents === null) return "Écris le montant.";
      if (cents) amounts[payment] = cents;
      if (cents && reserve.value) reserves[payment] = reserve.value;
    }
    const sold = Object.fromEntries(Object.entries(quantities).filter(([, count]) => count));
    if (!Object.keys(sold).length && !Object.keys(amounts).length) {
      return "Indique ce qui est parti ou l’argent reçu.";
    }
    const { value: event } = refs.event;
    const name = refs.name.value.trim();
    return { n: name, d: refs.day.value, ev: event, q: sold, m: amounts, to: reserves };
  }

  function save(values) {
    if (sale) changeRecord(sale, values);
    else band.vnt.push(createRecord(values));
  }
}

/** Réserves choisies la dernière fois : elles changent rarement d'un concert à l'autre. */
function findLastReserves(band) {
  const reserves = {};
  for (const { to = {} } of listActive(band.vnt)) Object.assign(reserves, to);
  return reserves;
}
