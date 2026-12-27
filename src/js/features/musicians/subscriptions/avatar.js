/** Photo d'un musicien suivi, ou sa première lettre en attendant. */
import { createAvatar } from "../../../shared/avatar/avatar.js";
import { loadProfiles } from "../../../bridges/messages.js";

export function createSubscriberAvatar({ id, name }, size) {
  const initial = createAvatar(id, name, size);
  Promise.resolve(loadProfiles([id])).then(
    () => initial.replaceWith(createAvatar(id, name, size)),
    (error) => console.warn("Photo", error),
  );
  return initial;
}
