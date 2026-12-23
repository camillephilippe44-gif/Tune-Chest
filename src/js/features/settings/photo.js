/** Photo du compte, montrée aux autres musiciens, et photos des profils de l'appareil. */
import { requestServer } from "../../shared/legacy.js";
import { getAccount, getPhoto, reloadPhotos, rememberPhoto } from "../../shared/legacy-account.js";
import { getCurrentProfile, getProfiles, saveProfiles } from "../../shared/legacy-profiles.js";
import { shrinkImage } from "../../shared/shrink-image.js";
import { showProfileButton } from "./profile-button.js";
import { getProfileUserId } from "./profiles.js";

const START_DELAY_MS = 3000;

/** `photo` : image en texte (data:), ou `null` pour la retirer. */
export async function savePhoto(photo) {
  const userId = getAccount().uid;
  const avatar = photo && (await shrinkImage(photo));
  await requestServer(`/rest/v1/members?user_id=eq.${userId}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ avatar }),
  });
  rememberPhoto(userId, avatar || "");
  const profile = getCurrentProfile();
  if (!avatar || !profile || getProfileUserId(profile) !== userId) return;
  profile.photo = avatar;
  saveProfiles();
  showProfileButton();
}

/** Au démarrage, reprend les photos changées depuis un autre appareil. */
export function startPhotoSync() {
  setTimeout(copyPhotosToProfiles, START_DELAY_MS);
}

async function copyPhotosToProfiles() {
  const owners = getProfiles()
    .map((profile) => ({ profile, userId: getProfileUserId(profile) }))
    .filter(({ userId }) => userId);
  if (!owners.length) return;
  await reloadPhotos(owners.map(({ userId }) => userId));
  let hasChanged = false;
  for (const { profile, userId } of owners) {
    const photo = getPhoto(userId);
    if (!photo || photo === profile.photo) continue;
    profile.photo = photo;
    hasChanged = true;
  }
  if (!hasChanged) return;
  saveProfiles();
  showProfileButton();
}
