/** Comptes → Ventes : stock de chaque article, et ventes de chaque concert. */
import { formatAmount } from "./money.js";
import { createLine, formatRecordDay } from "./parts.js";
import { openProductEditor } from "./product-editor.js";
import { listActive, sortByDay } from "./records.js";
import { openSaleEditor } from "./sale-editor.js";
import {
  countItems,
  countSold,
  countStock,
  hasStock,
  isPack,
  PRODUCT_TYPES,
  sumSale,
} from "./treasury.js";
import { addUp } from "./money.js";
import { createMessage, render } from "../templates.js";

const LOW_STOCK = 5;
const NO_PRODUCT = "Ajoute d’abord vos articles : CD, t-shirts, vente numérique…";
const NO_SALE = "Aucune vente. Après un concert, note ici ce qui est parti.";

export const getTypeIcon = ({ t: type }) =>
  (PRODUCT_TYPES.find(([id]) => id === type) || PRODUCT_TYPES[0])[1].split(" ")[0];

export function createSales(band, refresh) {
  const { content, refs } = render("sales");
  const products = listActive(band.prd);
  const sales = sortByDay(listActive(band.vnt));
  refs.addSale.addEventListener("click", () => openSaleEditor(band, null, {}, refresh));
  refs.addProduct.addEventListener("click", () => openProductEditor(band, null, refresh));
  if (!products.length) refs.addSale.remove();

  refs.products.append(
    ...(products.length
      ? products.map((product) => createProduct(band, product, refresh))
      : [createMessage(NO_PRODUCT)]),
  );
  refs.sales.append(
    ...(sales.length
      ? sales.map((sale) =>
          createSaleLine(band, sale, () => openSaleEditor(band, sale, {}, refresh)),
        )
      : [createMessage(NO_SALE)]),
  );
  refs.total.textContent = formatAmount(addUp(sales.map(sumSale)));
  if (!sales.length) refs.totalLine.remove();
  return content;
}

function createProduct(band, product, refresh) {
  const { content, refs } = render("product");
  refs.name.textContent = `${getTypeIcon(product)} ${product.n}`;
  refs.price.textContent = product.p ? formatAmount(product.p) : "";
  refs.sold.textContent = countSold(band, product.id);
  if (hasStock(product)) {
    const stock = countStock(band, product.id);
    refs.stock.textContent = stock;
    refs.stock.classList.toggle("is-low", stock <= LOW_STOCK);
  } else refs.stock.textContent = isPack(product) ? "" : "∞";
  refs.line.addEventListener("click", () => openProductEditor(band, product, refresh));
  return content;
}

export const createSaleLine = (band, sale, onOpen) =>
  createLine({
    title: `💿 ${sale.n || "Vente"}`,
    details: [formatRecordDay(sale), `${countItems(sale, band.prd)} articles partis`],
    amount: sumSale(sale),
    onOpen,
  });
