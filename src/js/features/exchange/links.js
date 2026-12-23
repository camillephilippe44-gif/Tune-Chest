/** Liens « #tc=… » (morceaux) et « #abo=… » (répertoire de groupe), dans l'adresse ou un message. */
import { openDialog } from "../../shared/dom.js";
import { isInstalledApp } from "../../shared/device.js";
import { decodeShareCode } from "../../shared/legacy-sharing.js";
import { notify } from "../../shared/legacy.js";
import { copyText } from "../../shared/share-text.js";
import { countContent, isCatalogue, offerImport } from "./received.js";
import { drawSubscriptionCard } from "./subscription-card.js";
import { askToSubscribe } from "./subscription.js";
import { render } from "./templates.js";

const SHARE_LINK = /^#tc=(TCQ[01]:[\w-]+)/;
const SHARE_CODE = /TCQ[01]:[\w-]+/;
const SUBSCRIPTION = /#abo=(\S+)/;

/** À l'ouverture de l'appli par un lien. */
export async function openAddressLink() {
  const { hash } = location;
  const code = SHARE_LINK.exec(hash)?.[1];
  const address = SUBSCRIPTION.exec(hash)?.[1];
  if (!code && !address) return;
  history.replaceState(null, "", location.pathname + location.search);
  if (code) await openShare(code);
  else openSubscription(address);
}

async function openShare(code) {
  const content = await tryToDecode(code);
  if (!content) notify("Lien illisible ou incomplet.");
  else if (isInstalledApp()) offerImport(content);
  else openChoice(content, code);
}

/** Bouton 📥 : un code, un lien, ou le texte d'une sauvegarde, collé depuis un message. */
export async function importFromText(text) {
  const code = SHARE_CODE.exec(text)?.[0];
  if (code) {
    offerImport(await tryToDecode(code));
    return;
  }
  const address = SUBSCRIPTION.exec(text)?.[1];
  if (address && openSubscription(address)) return;
  const content = findCatalogue(String(text || ""));
  if (content) offerImport(content);
  else {
    notify("Rien à importer dans le presse-papier : copie d’abord le lien ou le message reçu.");
  }
}

async function tryToDecode(code) {
  try {
    return await decodeShareCode(code);
  } catch (error) {
    console.warn("Lien abîmé", error);
    return null;
  }
}

/** Rend `false` si l'adresse est illisible. */
function openSubscription(encodedAddress) {
  try {
    askToSubscribe(decodeURIComponent(encodedAddress)).then(drawSubscriptionCard);
    return true;
  } catch (error) {
    console.warn("Adresse abîmée", error);
    return false;
  }
}

/** Catalogue écrit au milieu d'un message. Les messageries changent parfois les guillemets. */
function findCatalogue(text) {
  const plain = text.replace(/[“”]/g, '"');
  try {
    const content = JSON.parse(plain.slice(plain.indexOf("{"), plain.lastIndexOf("}") + 1));
    return isCatalogue(content) ? content : null;
  } catch {
    return null;
  }
}

/**
 * Sur iPhone, un lien s'ouvre dans Safari, qui ne partage pas ses données avec l'appli installée :
 * on propose de copier le code, pour le reprendre dans l'appli.
 */
function openChoice(content, code) {
  const { refs } = render("received");
  const close = openDialog(refs.dialog);
  refs.count.textContent = `${countContent(content)}.`;
  refs.copy.addEventListener("click", () => copyText(code, "Copié : ouvre l’appli et touche 📥."));
  refs.importHere.addEventListener("click", () => {
    close();
    offerImport(content);
  });
  refs.close.addEventListener("click", close);
}
