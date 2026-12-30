/** Ajouter une vidéo en ligne à ma collection, depuis son lien. */
import { askText, goToTab, notify, rememberPlace, saveData } from "../../../bridges/common.js";
import { addMyVideo } from "./collection.js";
import { completeLink, describeLink, YOUTUBE } from "../../../shared/links.js";
import { fetchAbout } from "../../../shared/youtube/about.js";
import { unfold } from "../folding-card.js";

const LONGEST_NAME = 90;

/** Le texte partagé par une appli entoure parfois le lien d'une phrase. */
function readLink(text) {
  const [found] = /https?:\/\/\S+/.exec(text) || [text.trim()];
  const url = completeLink(found);
  return describeLink(url) && url;
}

/** `onAdded(id)` : elle est dans la collection. */
export async function askOnlineVideo(onAdded) {
  const text = await askText("Colle le lien de la vidéo (YouTube…)", "");
  if (!text?.trim()) return;
  const url = readLink(text);
  if (!url) {
    notify("Ce lien n’est pas reconnu. Dans YouTube : Partager, puis Copier le lien.");
    return;
  }
  onAdded(await keep(url, ""));
}

async function keep(url, name) {
  const { site } = describeLink(url);
  const about = name || site !== YOUTUBE ? {} : await fetchAbout(url);
  const id = addMyVideo(url, (name || about.title || site).slice(0, LONGEST_NAME));
  saveData();
  return id;
}

/** Depuis un morceau : le lien est gardé, et la vidéo s'ouvre pour la travailler. */
export async function practiseOnline(url, name) {
  unfold(await keep(url, name));
  rememberPlace();
  goToTab("vid");
}
