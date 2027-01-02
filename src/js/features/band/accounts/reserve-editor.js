/** Fenêtre d'une réserve. Écrire une autre somme, c'est l'avoir recomptée. */
import { mountChoice } from "../../../shared/choice.js";
import { render } from "../templates.js";
import { parseAmount, toField } from "./money.js";
import { openForm } from "./parts.js";
import { changeRecord, createRecord } from "./records.js";
import { computeBalance } from "./treasury.js";

const CHECKS = "q";

export function openReserveEditor(band, reserve, refresh) {
  const { refs } = render("reserve-editor");
  const balance = reserve ? computeBalance(band, reserve) : null;
  refs.name.value = reserve?.n || "";
  refs.holder.value = reserve?.w || "";
  refs.amount.value = toField(balance);
  refs.checkCount.value = reserve?.nb || "";
  const kind = mountChoice(refs.kind, reserve?.k || "l", showChecks);
  showChecks(kind.getValue());

  openForm(refs, {
    record: reserve,
    refresh,
    read() {
      const amount = parseAmount(refs.amount.value || "0");
      const name = refs.name.value.trim();
      if (!name) return "Écris le nom de la réserve.";
      if (amount === null) return "Écris le montant.";
      const isChecks = kind.getValue() === CHECKS;
      const checkCount = isChecks ? Number(refs.checkCount.value) || null : null;
      return { n: name, w: refs.holder.value.trim(), k: kind.getValue(), nb: checkCount, amount };
    },
    onSave({ amount, ...values }) {
      if (!reserve) {
        band.res.push(createRecord({ ...values, c: amount }));
        return;
      }
      changeRecord(reserve, values);
      if (amount === balance) return;
      reserve.c = amount;
      reserve.at = new Date().toISOString();
    },
  });

  function showChecks(chosen) {
    refs.checks.hidden = chosen !== CHECKS;
  }
}
