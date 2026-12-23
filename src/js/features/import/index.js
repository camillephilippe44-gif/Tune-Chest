/** Import de morceaux, suites, setlists et chansons reçus (fichier, lien, message, ami, élève…). */
import { provide } from "../../bridges/registry.js";
import { importCatalogue } from "./import-catalogue.js";

provide({ importCatalogue });
