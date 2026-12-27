/** Connexion au compte : une adresse email, puis le code reçu. Pas de mot de passe. */
import { describeError, openPrivacy } from "../../bridges/common.js";
import {
  getAccount,
  hasOwnAccount,
  rememberSession,
  requestAnonymously,
} from "../../bridges/account.js";
import { offerTheSession } from "../../bridges/search.js";
import { finishSignIn } from "./after-sign-in.js";
import { showOwnProfile } from "./own-profile.js";
import { render } from "./templates.js";

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MIN_CODE_LENGTH = 6;
/** Le serveur range le code sous un type différent selon l'état du compte. */
const CODE_TYPES = ["email", "signup", "magiclink"];
const OFFER_DELAY_MS = 400;

/** `account` : l'ancienne connexion, si elle a expiré. */
export function drawSignIn(panel, account) {
  const { content, refs } = render("sign-in");
  const say = (text) => {
    refs.message.textContent = text;
  };
  showOwnProfile(refs.profile);
  if (!hasOwnAccount()) refs.otherAddress.remove();
  if (!account?.dead) refs.expired.remove();
  refs.email.value = account?.email || "";
  refs.privacy.addEventListener("click", openPrivacy);
  refs.send.addEventListener("click", async () => {
    const email = refs.email.value.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      say("Adresse email invalide.");
      return;
    }
    refs.send.disabled = true;
    say("Envoi du code…");
    try {
      await sendCode(email);
      say("");
      showCodeForm(refs.codeForm, { email, panel, say });
    } catch (error) {
      say(describeError(error));
    }
    refs.send.disabled = false;
  });
  panel.container.replaceChildren(content);
}

const sendCode = (email) =>
  requestAnonymously("/auth/v1/otp", {
    method: "POST",
    body: JSON.stringify({ email, create_user: true }),
  });

function showCodeForm(container, { email, panel, say }) {
  const { content, refs } = render("sign-in-code");
  refs.sent.textContent =
    `Code envoyé à ${email}. Pas reçu ? Regarde dans les spams (expéditeur « ReelMate »), ` +
    "ou renvoie un code dans une minute.";
  refs.confirm.addEventListener("click", async () => {
    const code = refs.code.value.replace(/\D/g, "");
    if (code.length < MIN_CODE_LENGTH) {
      say("Tape le code reçu par email.");
      return;
    }
    refs.confirm.disabled = true;
    say("Vérification…");
    try {
      rememberNewSession(await checkCode(email, code), email);
    } catch (error) {
      refs.confirm.disabled = false;
      say(describeError(error));
      return;
    }
    say("");
    await finishSignIn(panel.redraw);
    setTimeout(offerTheSession, OFFER_DELAY_MS);
  });
  container.replaceChildren(content);
  refs.code.focus();
}

/** Essaie le code sous chaque type. Rend la connexion, ou échoue avec la première erreur. */
async function checkCode(email, code) {
  let firstError = null;
  for (const type of CODE_TYPES) {
    try {
      const session = await requestAnonymously("/auth/v1/verify", {
        method: "POST",
        body: JSON.stringify({ type, email, token: code }),
      });
      if (session?.access_token) return session;
      break;
    } catch (error) {
      firstError ??= error;
    }
  }
  throw firstError ?? new Error("");
}

/** Garde les réglages de l'ancienne connexion, pour ne pas renvoyer une sauvegarde identique. */
function rememberNewSession(session, email) {
  const previous = getAccount() || {};
  const { h, last } = previous;
  rememberSession(session, { auto: previous.auto !== false, email, h, last });
}
