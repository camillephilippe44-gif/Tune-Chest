/** Fenêtre « Qui es-tu ? » : nom, prénom et pseudo, demandés après la première connexion. */
import { describeError, toast } from "../../shared/legacy.js";
import { getAccount, loadPseudo, savePseudo, updateAccount } from "../../shared/legacy-account.js";
import { cleanName, joinName, loadIdentity, saveAutomaticPseudo, saveName } from "./members.js";
import { render } from "./templates.js";

const FOCUS_DELAY_MS = 50;

/** Rend `false` si la personne n'a toujours pas de pseudo. */
export async function askIdentityIfMissing() {
  const account = getAccount();
  if (!account?.uid || account.dead) return true;
  const pseudo = await loadPseudo();
  if (pseudo === null) return true;

  let identity = { firstName: "", lastName: "" };
  if (pseudo) {
    try {
      identity = await loadIdentity();
    } catch {
      return true;
    }
    if (identity.firstName && identity.lastName) return true;
  }
  updateAccount({ nmAsk: 1 });
  return (await askIdentity({ ...identity, pseudo })) || Boolean(pseudo);
}

/** Rend une promesse : `true` si c'est enregistré, `false` pour « Plus tard ». */
function askIdentity({ firstName, lastName, pseudo }) {
  return new Promise((resolve) => {
    const { refs } = render("identity");
    const close = (isSaved) => {
      refs.dialog.remove();
      resolve(isSaved);
    };
    (pseudo ? refs.introNew : refs.introAgain).remove();
    refs.lastName.value = lastName;
    refs.firstName.value = firstName;
    refs.pseudo.value = pseudo;
    refs.later.addEventListener("click", () => close(false));
    refs.save.addEventListener("click", async () => {
      refs.save.disabled = true;
      refs.message.textContent = "";
      try {
        await saveIdentity(readForm(refs), pseudo);
        close(true);
      } catch (error) {
        refs.save.disabled = false;
        refs.message.textContent = describeError(error);
      }
    });
    document.body.append(refs.dialog);
    setTimeout(() => (lastName ? refs.pseudo : refs.lastName).focus(), FOCUS_DELAY_MS);
  });
}

const readForm = (refs) => ({
  firstName: cleanName(refs.firstName.value),
  lastName: cleanName(refs.lastName.value),
  pseudo: cleanName(refs.pseudo.value),
});

async function saveIdentity({ firstName, lastName, pseudo }, previousPseudo) {
  if (!pseudo && !(firstName && lastName)) {
    throw new Error("Mets au moins ton prénom et ton nom, ou un pseudo.");
  }
  if (!getAccount()?.uid) throw new Error("Session expirée : reconnecte-toi.");
  let savedPseudo = pseudo;
  if (!pseudo) savedPseudo = await saveAutomaticPseudo(firstName, lastName);
  else if (pseudo !== previousPseudo) await savePseudo(pseudo);
  await saveName(firstName, lastName);
  toast("👤 Enregistré", [joinName(firstName, lastName), savedPseudo].filter(Boolean).join(" · "));
}
