/**
 * Langue de l'appli. Les écrans sont écrits en français ; en anglais, chaque texte est traduit au
 * moment où il apparaît (dictionnaire : data/i18n-en.js).
 *
 * À charger avant les icônes dessinées : les textes du dictionnaire contiennent les émojis.
 */
import { EN2, EP } from "../../../data/i18n-en.js";
import { exposeToLegacy } from "../../shared/legacy.js";
import { STORAGE } from "../../shared/legacy-profiles.js";
import { readSettingText } from "../../shared/storage.js";
import { watchPage } from "./page.js";
import { createTranslator } from "./translator.js";

const language = readSettingText(STORAGE.language) || "fr";
const toEnglish = createTranslator({ exact: EN2, patterns: EP });
const translate = (text) => (language === "en" ? toEnglish(text) : text);

exposeToLegacy({ Translation: { language, translate } });

document.documentElement.lang = language;
if (language === "en") watchPage(toEnglish);
