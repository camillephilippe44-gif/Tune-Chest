/** Profil public, dans la fenêtre du compte : photo, nom, instruments, pseudo. */
import { createAvatar } from "../../shared/avatar/avatar.js";
import { describeError, notify, toast } from "../../shared/legacy.js";
import {
  countMessages,
  getAccount,
  loadPseudo,
  openMessages,
  reloadPhotos,
  savePseudo,
} from "../../shared/legacy-account.js";
import { publishAutomatically } from "./after-sign-in.js";
import { cleanInstruments, loadIdentity, saveInstruments, saveName } from "./members.js";
import { savePhoto } from "./photo.js";
import { choosePhoto } from "./photo-file.js";
import { render } from "./templates.js";

const PHOTO_SIZE = 56;

/** `onPseudoSaved` : le catalogue vient d'être rendu visible ; `onLeave` ferme la fenêtre. */
export async function drawProfileForm(container, { onPseudoSaved, onLeave }) {
  const pseudo = await loadPseudo();
  if (pseudo === null) {
    container.replaceChildren();
    return;
  }
  const { content, refs } = render("profile-form");
  mountPhoto(refs, pseudo);
  mountIdentity(refs, pseudo);
  mountPseudo(refs, pseudo, async () => {
    drawProfileForm(container, { onPseudoSaved, onLeave });
    if (await publishAutomatically()) onPseudoSaved();
  });
  const messageCount = countMessages();
  refs.messages.textContent = `💬 Messages${messageCount ? ` (${messageCount})` : ""}`;
  refs.messages.addEventListener("click", () => {
    onLeave();
    openMessages();
  });
  container.replaceChildren(content);
}

function mountPhoto(refs, pseudo) {
  const userId = getAccount().uid;
  const showPhoto = () => refs.photo.replaceChildren(createAvatar(userId, pseudo, PHOTO_SIZE));
  const changePhoto = async (photo) => {
    await savePhoto(photo);
    showPhoto();
  };
  showPhoto();
  reloadPhotos([userId]).then(showPhoto);
  (pseudo ? refs.photoNeedsPseudo : refs.photoButtons).remove();
  refs.choosePhoto.addEventListener("click", () =>
    tryTo(async () => {
      const photo = await choosePhoto();
      if (!photo) return;
      await changePhoto(photo);
      toast("📷 Photo enregistrée", "Les autres musiciens la voient à côté de ton pseudo");
    }),
  );
  refs.removePhoto.addEventListener("click", () => tryTo(() => changePhoto(null)));
}

function mountIdentity(refs, pseudo) {
  loadIdentity()
    .then(({ firstName, lastName, instruments }) => {
      refs.instruments.value = instruments;
      refs.firstName.value = firstName;
      refs.lastName.value = lastName;
    })
    .catch((error) => console.warn("Profil public non chargé", error));

  const saveNames = () =>
    tryTo(async () => {
      const fullName = await saveName(refs.firstName.value.trim(), refs.lastName.value.trim());
      toast("👤 Enregistré", fullName);
    });
  for (const input of [refs.firstName, refs.lastName]) {
    input.disabled = !pseudo;
    input.addEventListener("change", saveNames);
  }
  refs.instruments.addEventListener("change", () =>
    tryTo(async () => {
      const instruments = cleanInstruments(refs.instruments.value);
      refs.instruments.value = instruments;
      await saveInstruments(instruments);
      toast("🎵 Instrument enregistré", instruments || "(aucun)");
    }),
  );
}

function mountPseudo(refs, pseudo, onSaved) {
  if (!pseudo) refs.pseudoLabel.textContent += " (à choisir pour partager)";
  refs.pseudo.value = pseudo;
  refs.savePseudo.textContent = pseudo ? "Modifier" : "Enregistrer";
  refs.savePseudo.classList.toggle("p", !pseudo);
  refs.savePseudo.addEventListener("click", async () => {
    refs.savePseudo.disabled = true;
    await tryTo(async () => {
      toast("👤 Pseudo enregistré", await savePseudo(refs.pseudo.value));
      await onSaved();
    });
    refs.savePseudo.disabled = false;
  });
}

/** Exécute une action ; si elle échoue, dit pourquoi à la personne. */
async function tryTo(action) {
  try {
    await action();
  } catch (error) {
    notify(describeError(error));
  }
}
