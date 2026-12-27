/** Fenêtre d'un article : nom, sorte, prix et stock. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { getCurrentDay } from "../agenda/events.js";
import { render } from "../templates.js";
import { parseAmount, toField } from "./money.js";
import { openForm } from "./parts.js";
import { changeRecord, createRecord } from "./records.js";
import { countStock, hasStock, isPack, PRODUCT_TYPES } from "./treasury.js";

export function openProductEditor(band, product, refresh) {
  const { refs } = render("product-editor");
  addOptions(
    refs.type,
    PRODUCT_TYPES.map(([value, label]) => ({ value, label })),
  );
  selectValue(refs.type, product?.t || PRODUCT_TYPES[0][0]);
  refs.name.value = product?.n || "";
  refs.price.value = toField(product?.p);
  refs.cdCount.value = product?.cd || "";
  refs.shirtCount.value = product?.ts || "";
  const stock = product ? countStock(band, product.id) : 0;
  refs.stock.value = product ? stock : "";
  refs.type.addEventListener("change", showStock);
  showStock();

  openForm(refs, {
    record: product,
    refresh,
    read() {
      const name = refs.name.value.trim();
      if (!name) return "Écris le nom de l’article.";
      const price = parseAmount(refs.price.value || "0");
      if (price === null) return "Écris le montant.";
      const values = { n: name, t: refs.type.value, p: price, cd: null, ts: null };
      if (!isPack(values)) return values;
      const cd = Number(refs.cdCount.value) || null;
      const ts = Number(refs.shirtCount.value) || null;
      if (!cd && !ts) return "Indique ce que contient le pack.";
      return { ...values, cd, ts };
    },
    onSave(values) {
      const saved = product || createRecord({});
      changeRecord(saved, values);
      if (!product) band.prd.push(saved);
      // Le stock compté devient une entrée ou une sortie : les ventes continuent de s'en déduire.
      const change = Math.round(Number(refs.stock.value || stock)) - stock;
      if (change && hasStock(saved)) {
        band.stk.push(createRecord({ p: saved.id, q: change, d: getCurrentDay() }));
      }
    },
  });

  function showStock() {
    const type = { t: refs.type.value };
    refs.stockField.hidden = !hasStock(type);
    refs.stockHelp.hidden = !hasStock(type);
    refs.packFields.hidden = !isPack(type);
  }
}
