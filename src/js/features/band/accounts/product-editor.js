/** Fenêtre d'un article : nom, sorte, prix et stock. */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { getCurrentDay } from "../agenda/events.js";
import { render } from "../templates.js";
import { parseAmount, toField } from "./money.js";
import { openForm } from "./parts.js";
import { changeRecord, createRecord } from "./records.js";
import { countStock, hasStock, PRODUCT_TYPES } from "./treasury.js";

export function openProductEditor(band, product, refresh) {
  const { refs } = render("product-editor");
  addOptions(
    refs.type,
    PRODUCT_TYPES.map(([value, label]) => ({ value, label })),
  );
  selectValue(refs.type, product?.t || PRODUCT_TYPES[0][0]);
  refs.name.value = product?.n || "";
  refs.price.value = toField(product?.p);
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
      return { n: name, t: refs.type.value, p: price };
    },
    onSave(values) {
      const saved = product || createRecord(values);
      if (product) changeRecord(product, values);
      else band.prd.push(saved);
      // Le stock compté devient une entrée ou une sortie : les ventes continuent de s'en déduire.
      const change = Math.round(Number(refs.stock.value || stock)) - stock;
      if (change && hasStock(saved)) {
        band.stk.push(createRecord({ p: saved.id, q: change, d: getCurrentDay() }));
      }
    },
  });

  function showStock() {
    refs.stockField.hidden = !hasStock({ t: refs.type.value });
  }
}
