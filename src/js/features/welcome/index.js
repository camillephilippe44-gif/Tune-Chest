/** Accueil : bienvenue à la première ouverture, puis base de morceaux après la connexion. */
import { provide } from "../../bridges/registry.js";
import { offerTheSession } from "./the-session.js";
import { welcomeOnce } from "./welcome.js";

/** L'appli s'affiche d'abord. */
const WELCOME_DELAY_MS = 900;

provide({ offerTheSession });
setTimeout(welcomeOnce, WELCOME_DELAY_MS);
