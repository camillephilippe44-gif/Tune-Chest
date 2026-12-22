/** Import de morceaux, suites, setlists et chansons reçus (fichier, lien, message, ami, élève…). */
import { exposeToLegacy } from "../../shared/legacy.js";
import { importCatalogue } from "./import-catalogue.js";

exposeToLegacy({ importCatalogue });
