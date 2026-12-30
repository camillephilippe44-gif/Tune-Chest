/** Titre et chaîne d'une vidéo YouTube, demandés au site ; rien n'est téléchargé d'autre. */
const SERVICES = [
  "https://www.youtube.com/oembed?format=json&url=",
  "https://noembed.com/embed?url=",
];

/** `{ title, author, channelUrl }` ; champs vides si la vidéo est inconnue ou sans réseau. */
export async function fetchAbout(url) {
  for (const service of SERVICES) {
    try {
      const response = await fetch(service + encodeURIComponent(url));
      if (!response.ok) continue;
      const { title, author_name: author, author_url: channelUrl } = await response.json();
      if (author) return { title: title || "", author, channelUrl };
    } catch (error) {
      console.warn("Auteur de la vidéo introuvable", error);
    }
  }
  return { title: "", author: "", channelUrl: "" };
}
