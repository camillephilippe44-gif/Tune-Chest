/** Questions posées avant de changer beaucoup de morceaux d'un coup. */
import { confirmAction } from "../../bridges/common.js";

/** Vrai : garder les morceaux de cet appareil, et les renvoyer sur le compte. */
export const askToKeepDevice = (deviceCount, accountCount) =>
  confirmAction(
    `⚠️ Synchro : ton compte en ligne ne contient que ${accountCount} morceaux, ` +
      `alors que cet appareil en a ${deviceCount}.\n\n` +
      "OK : garder les morceaux de cet appareil et les renvoyer sur ton compte (recommandé).\n" +
      "Annuler : prendre la version du compte.",
  );

/** Vrai : prendre la version du compte. */
export const askToTakeAccount = (deviceCount, accountCount) =>
  confirmAction(
    `⚠️ Synchro : cet appareil n’a que ${deviceCount} morceaux, ton compte en a ${accountCount}.` +
      "\n\nOK : prendre la version du compte (recommandé).\n" +
      "Annuler : garder cet appareil tel quel.",
  );

/** Vrai : fusionner ; faux : remplacer le contenu de l'appareil par celui du compte. */
export const askToMerge = (deviceCount, accountCount) =>
  confirmAction(
    `Ton compte contient déjà un catalogue synchronisé (${accountCount} morceaux).\n\n` +
      `OK : fusionner avec ce que contient cet appareil (${deviceCount} morceaux) — ` +
      "rien n’est perdu.\n" +
      "Annuler : remplacer le contenu de cet appareil par celui du compte.",
  );
