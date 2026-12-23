/** Copie une suite d'un autre profil de l'appareil, avec ses morceaux. */
import { addOptions, openDialog } from "../../shared/dom.js";
import { countSets, getActiveTab, notify, openTab } from "../../shared/legacy.js";
import {
  STORAGE,
  getCurrentProfile,
  getCurrentProfileId,
  getProfiles,
} from "../../shared/legacy-profiles.js";
import { importReceived } from "../../shared/legacy-sets.js";
import { readSetting } from "../../shared/storage.js";
import { createMessage, render } from "./templates.js";
import { packReceivedTune } from "./tune-pack.js";

export function openProfileCopy() {
  const others = getProfiles().filter(({ id }) => id !== getCurrentProfileId());
  if (!others.length) {
    notify("Il n’y a pas d’autre profil. Crées-en un avec la pastille en haut.");
    return;
  }
  const { dialog, ...refs } = render("profile-copy").refs;
  const close = openDialog(dialog);
  refs.help.textContent =
    `Copie une suite d’un autre profil vers « ${getCurrentProfile()?.name || ""} ».` +
    " Ses morceaux (avec partitions) sont copiés aussi, sans doublon si tu les as déjà.";
  addOptions(
    refs.profiles,
    others.map(({ id, name }) => ({ value: id, label: name })),
  );
  const showSets = () => fillSets(refs.sets, refs.profiles.value, close);
  refs.profiles.addEventListener("change", showSets);
  refs.close.addEventListener("click", close);
  showSets();
}

function fillSets(container, profileId, close) {
  const { sets = [], tunes = [] } = readSetting(STORAGE.catalogueOf(profileId), {});
  const findTune = (id) => tunes.find((tune) => String(tune.id) === String(id));
  container.replaceChildren(...sets.map((set) => createProfileSet(set, findTune, close)));
  if (!sets.length) container.append(createMessage("Ce profil n’a pas encore de suite."));
}

function createProfileSet(set, findTune, close) {
  const { card, name, titles, copy } = render("profile-set").refs;
  name.textContent = set.name;
  titles.textContent = set.ids.map((id) => findTune(id)?.title || "?").join(" → ");
  copy.addEventListener("click", () => copySet(set, findTune, close));
  return card;
}

function copySet({ name, ids, ctx }, findTune, close) {
  const tunes = [...new Set(ids.map(findTune).filter(Boolean))];
  const countBefore = countSets();
  importReceived({
    app: "tune-chest",
    v: 2,
    tunes: tunes.map(packReceivedTune),
    sets: [{ name, ids: ids.map(String), ctx: ctx || [] }],
  });
  if (countSets() === countBefore) {
    notify("Cette suite est déjà dans ton profil.");
    return;
  }
  close();
  openTab(getActiveTab());
}
