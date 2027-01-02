/** Fenêtre d'une ligne de compta : recette, dépense ou virement d'une réserve à l'autre. */
import { getCurrentDay } from "../agenda/events.js";
import { mountChoice } from "../../../shared/choice.js";
import { render } from "../templates.js";
import { parseAmount, toField } from "./money.js";
import { fillEventChoice, fillReserveChoice, openForm } from "./parts.js";
import { changeRecord, createRecord } from "./records.js";
import { EXPENSE, TRANSFER } from "./treasury.js";

/** `draft` : valeurs proposées pour une nouvelle ligne, comme `{ k, n, ev, d }`. */
export function openEntryEditor(band, entry, draft, refresh) {
  const { refs } = render("entry-editor");
  const values = entry || { k: EXPENSE, d: getCurrentDay(), ok: 1, ...draft };
  refs.name.value = values.n || "";
  refs.amount.value = toField(values.c);
  refs.day.value = values.d || "";
  refs.who.value = values.w || "";
  refs.isSettled.checked = Boolean(values.ok);
  fillEventChoice(refs.event, band, values.ev);
  fillReserveChoice(refs.reserve, band, values.res);
  fillReserveChoice(refs.secondReserve, band, values.res2);
  const kind = mountChoice(refs.kind, values.k, showKind);
  showKind(values.k);

  openForm(refs, {
    record: entry,
    refresh,
    read,
    onSave(saved) {
      if (!entry) {
        band.cpt.push(createRecord(saved));
        return;
      }
      // Réglée aujourd'hui : c'est maintenant que l'argent bouge, pas à la création de la ligne.
      if (saved.ok && !entry.ok) entry.at = new Date().toISOString();
      changeRecord(entry, saved);
    },
  });

  function showKind(chosen) {
    const isTransfer = chosen === TRANSFER;
    refs.secondReserveField.hidden = !isTransfer;
    refs.details.hidden = isTransfer;
    refs.reserveName.textContent = isTransfer ? "De la réserve" : "Réserve";
  }

  function read() {
    const isTransfer = kind.getValue() === TRANSFER;
    const amount = parseAmount(refs.amount.value);
    const name = refs.name.value.trim();
    if (!name && !isTransfer) return "Écris de quoi il s’agit.";
    if (!(amount > 0)) return "Écris le montant.";
    if (isTransfer && (!refs.reserve.value || !refs.secondReserve.value)) {
      return "Choisis les deux réserves.";
    }
    return {
      k: kind.getValue(),
      n: name,
      c: amount,
      d: refs.day.value,
      w: isTransfer ? "" : refs.who.value.trim(),
      ev: isTransfer ? "" : refs.event.value,
      ok: isTransfer || refs.isSettled.checked ? 1 : null,
      res: refs.reserve.value,
      res2: isTransfer ? refs.secondReserve.value : "",
    };
  }
}
