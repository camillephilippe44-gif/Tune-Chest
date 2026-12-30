/** Partager une chanson : l'envoyer à un musicien, ou la montrer sur sa page de musicien. */
import { openDialog } from "../../shared/dom.js";
import { getActiveTab, openAccount, saveData, toast } from "../../bridges/common.js";
import {
  isCataloguePublic,
  isSignedInToShare,
  publishSoon,
  sendToMusician,
} from "../../bridges/songs.js";
import { isOwnSong, packSong } from "./library.js";
import { keepShownGrid } from "./song-grid.js";
import { showSongs } from "./screen.js";
import { render } from "./templates.js";

const HIDDEN_PAGE_HELP =
  "Ta page n’est pas visible pour l’instant : coche " +
  "« Rendre mon catalogue visible par les autres musiciens » dans ⚙️ Réglages → Compte.";
const WEB_LYRICS_HELP =
  "Ses paroles viennent d’internet : elles restent chez toi, ta page montre la chanson sans elles.";
const PRIVATE_HELP = "De base, une chanson n’est visible que par toi.";

export function openShareDialog(song) {
  const { refs } = render("share-song");
  const close = openDialog(refs.dialog);
  refs.title.textContent = `📤 ${song.title}`;
  refs.close.addEventListener("click", close);
  if (!isSignedInToShare()) {
    refs.signedIn.remove();
    refs.createAccount.addEventListener("click", () => {
      close();
      openAccount();
    });
    return;
  }
  refs.signedOut.remove();
  refs.send.addEventListener("click", () => {
    close();
    const content = {
      app: "tune-chest",
      v: 2,
      tunes: [],
      sets: [],
      songs: [packSong(keepShownGrid(song))],
    };
    sendToMusician(content, `🎵 ${song.title}`);
  });
  if (isOwnSong(song)) {
    refs.bandHelp.remove();
    bindPublication(refs, song);
  } else refs.publication.remove();
}

function bindPublication({ isPublic, publicHelp }, song) {
  const showHelp = () => {
    const publicText = song.lweb ? WEB_LYRICS_HELP : PRIVATE_HELP;
    publicHelp.textContent = song.pub && !isCataloguePublic() ? HIDDEN_PAGE_HELP : publicText;
  };
  isPublic.checked = Boolean(song.pub);
  showHelp();
  isPublic.addEventListener("change", () => {
    if (isPublic.checked) song.pub = 1;
    else delete song.pub;
    saveData();
    publishSoon();
    toast(song.pub ? "🌍 Chanson publique" : "🔒 Chanson privée", song.title, true);
    showHelp();
    if (getActiveTab() === "songs") showSongs();
  });
}
