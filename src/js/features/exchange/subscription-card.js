/** Écran « 📡 Répertoire de groupe » : s'abonner, mettre à jour, publier le sien. */
import { addOptions } from "../../shared/dom.js";
import { getSetCategory } from "../../shared/legacy-setlists.js";
import { confirmAction, getData, notify } from "../../shared/legacy.js";
import { saveTextFile } from "../../shared/save-file.js";
import { listRepertoires } from "../../shared/repertoires.js";
import { shareText } from "../../shared/share-text.js";
import { createPublication } from "./publication.js";
import { getSubscription, unsubscribe, update } from "./subscription.js";
import { render } from "./templates.js";

const FILE_NAME = "groupe.json";
const WEB_ADDRESS = /^https?:\/\//;

export function drawSubscriptionCard() {
  const card = document.getElementById("abocard");
  if (!card) return;
  const { content, refs } = render("subscription");
  const subscription = getSubscription();
  if (subscription) {
    refs.subscribe.remove();
    fillSubscription(refs, subscription);
  } else {
    refs.subscribed.remove();
    fillSubscribe(refs);
  }
  fillPublication(refs);
  card.replaceChildren(content);
}

/** Adresse du fichier publié à côté de l'appli. */
const getDefaultAddress = () => new URL(FILE_NAME, location.href).href;

async function updateFrom(url) {
  if (await update(url)) drawSubscriptionCard();
}

function fillSubscription({ address, update: updateButton, unsubscribe: button }, { url }) {
  address.textContent = url;
  updateButton.addEventListener("click", () => updateFrom(url));
  button.addEventListener("click", async () => {
    const question = "Se désabonner ? Les morceaux déjà ajoutés restent dans ton catalogue.";
    if (!(await confirmAction(question))) return;
    unsubscribe();
    drawSubscriptionCard();
  });
}

function fillSubscribe({ newAddress, confirmSubscribe, useDefault }) {
  useDefault.addEventListener("click", () => {
    newAddress.value = getDefaultAddress();
  });
  confirmSubscribe.addEventListener("click", () => {
    const url = newAddress.value.trim();
    if (WEB_ADDRESS.test(url)) updateFrom(url);
    else notify("Adresse invalide (https://…).");
  });
}

function fillPublication({ repertoire, exportFile, publishedAddress, sendLink }) {
  addOptions(
    repertoire,
    listRepertoires().map((name) => ({ value: name, label: name })),
  );
  publishedAddress.value = getDefaultAddress();
  exportFile.addEventListener("click", () => exportRepertoire(repertoire.value));
  sendLink.addEventListener("click", () => {
    const url = publishedAddress.value.trim();
    if (!WEB_ADDRESS.test(url)) {
      notify("Adresse de publication invalide.");
      return;
    }
    const link = `${location.origin}${location.pathname}#abo=${encodeURIComponent(url)}`;
    shareText(
      `ReelMate : rejoins le répertoire de groupe. Touche le lien pour t’abonner :\n${link}`,
    );
  });
}

async function exportRepertoire(context) {
  const publication = createPublication(getData(), context, getSetCategory);
  const count = publication.tunes.length;
  if (!count) {
    notify("Aucun morceau à exporter pour ce choix.");
    return;
  }
  const isSaved = (await saveTextFile(FILE_NAME, JSON.stringify(publication))) !== false;
  notify(isSaved ? `${count} morceaux exportés : fichier « groupe.json ».` : "Export impossible.");
}
