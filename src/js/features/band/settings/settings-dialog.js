/** Page « Réglages du groupe » : musiciens, frais, devise et coordonnées, par rubriques. */
import { getFirstName } from "../first-names.js";
import { addOptions, openDialog, selectValue } from "../../../shared/dom.js";
import { confirmAction, getLocale, saveData, toast, translate } from "../../../bridges/common.js";
import { listMusicians } from "../accounts/expenses.js";
import { formatRate, setCurrency } from "../accounts/money.js";
import { openMusiciansDialog } from "../accounts/musicians-dialog.js";
import { countAccounts, resetAccounts } from "../accounts/reset.js";
import { listPseudos } from "../members.js";
import { listSubstitutes } from "../substitutes/substitutes.js";
import { render } from "../templates.js";
import { mountChoiceList } from "./choice-list.js";
import {
  CURRENCIES,
  getCurrency,
  listContactLines,
  listRates,
  listThemeNames,
  listTypeNames,
} from "./settings.js";
import { mountSettingsPages } from "./settings-pages.js";

/** Nom court enregistré → champ de la page. */
const DETAILS = { ml: "mail", tel: "phone", web: "site", adm: "billing" };

export function openBandSettings(band, refresh) {
  const { refs } = render("band-settings");
  const close = openDialog(refs.dialog, refresh);
  refs.close.addEventListener("click", close);
  refs.musicians.addEventListener("click", () => openMusiciansDialog(band, showMusicians));
  const rates = mountChoiceList(band, "tar", refs.rateList, refs.addRate);
  mountChoiceList(band, "tfr", refs.typeList, refs.addType);
  mountChoiceList(band, "tan", refs.themeList, refs.addTheme);
  mountCurrency(refs.currency, band, () => {
    rates.draw();
    describePages(refs, band);
  });
  mountDetails(refs, band);
  showMusicians();
  mountReset(refs, band, close);
  mountSettingsPages(refs, () => describePages(refs, band));

  function showMusicians() {
    const substitutes = listSubstitutes(band).map(({ id }) => `🔄 ${getFirstName(id)}`);
    const names = [...listMusicians(band, listPseudos(band)).map(getFirstName), ...substitutes];
    refs.names.textContent = names.join(", ");
  }
}

/** Sous chaque rubrique, ce qu'elle contient déjà. */
function describePages(refs, band) {
  const join = (names) => names.map(translate).join(", ") || translate("Rien pour l’instant");
  const rates = listRates(band).map(({ r: rate }) => formatRate(rate));
  refs.ratesSummary.textContent = rates.join(" · ") || join([]);
  refs.typesSummary.textContent = join(listTypeNames(band));
  refs.themesSummary.textContent = join(listThemeNames(band));
  refs.contactSummary.textContent =
    listContactLines(band).join(" · ") || translate("Téléphone, e-mail, site, facturation");
}

function mountReset(refs, band, close) {
  if (!countAccounts(band)) {
    refs.resetPart.remove();
    return;
  }
  refs.reset.addEventListener("click", async () => {
    const question = band.sh
      ? "Remettre les frais à zéro, pour tous les membres du groupe ?"
      : "Remettre les frais de ce groupe à zéro ?";
    const notice = "Pour revenir en arrière : 🗑 Lignes retirées, en bas des frais.";
    if (!(await confirmAction(`${translate(question)}\n\n${translate(notice)}`))) return;
    resetAccounts(band);
    saveData();
    close();
    toast("🧹 Frais remis à zéro", band.name);
  });
}

function mountCurrency(select, band, onChange) {
  const names = new Intl.DisplayNames(getLocale(), { type: "currency" });
  addOptions(
    select,
    CURRENCIES.map((code) => ({ value: code, label: `${code} · ${names.of(code)}` })),
  );
  selectValue(select, getCurrency(band));
  select.addEventListener("change", () => {
    band.dev = select.value;
    setCurrency(band.dev);
    saveData();
    onChange();
  });
}

function mountDetails(refs, band) {
  for (const [name, field] of Object.entries(DETAILS)) {
    refs[field].value = band.inf?.[name] || "";
    refs[field].addEventListener("change", () => {
      if (!band.inf) band.inf = {};
      const value = refs[field].value.trim();
      if (value) band.inf[name] = value;
      else delete band.inf[name];
      saveData();
    });
  }
}
