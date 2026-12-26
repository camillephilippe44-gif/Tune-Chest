/** Dans le compte : rendre son catalogue visible par les autres musiciens, ou le masquer. */
import { addOptions } from "../../shared/dom.js";
import { describeError, notify, toast } from "../../bridges/common.js";
import {
  checkPublication,
  getAccount,
  listAccountProfiles,
  publishCatalogue,
  sendPublication,
  setPublication,
  updateAccount,
} from "../../bridges/account.js";
import {
  findProfile,
  getCurrentProfileId,
  getProfileCatalogue,
  getProfiles,
} from "../../bridges/profiles.js";
import { describeTuneCounts } from "./public-counts.js";
import { render } from "./templates.js";

const PUBLISH_LABEL = "🌍 Mettre à jour maintenant";

export async function drawPublicCatalogue(container) {
  const publication = await checkPublication();
  // Serveur injoignable : on ne sait pas si le catalogue est visible.
  if (publication === undefined) {
    container.replaceChildren();
    return;
  }
  const { content, refs } = render("public-catalogue");
  const redraw = () => drawPublicCatalogue(container);
  const isPublic = Boolean(publication);
  refs.isVisible.checked = isPublic;
  if (getProfiles().length > 1) {
    const profiles = listAccountProfiles().map(({ id, name }) => ({ value: id, label: name }));
    addOptions(refs.profile, profiles);
    refs.profile.value = isPublic ? publication.pid : getCurrentProfileId();
  } else {
    refs.profileRow.remove();
  }
  if (isPublic) drawState(refs.state, publication, redraw);

  const save = () => saveVisibility(refs);
  refs.isVisible.addEventListener("change", save);
  refs.profile.addEventListener("change", () => {
    if (refs.isVisible.checked) save();
  });
  container.replaceChildren(content);
}

async function saveVisibility({ isVisible, profile }) {
  const isPublic = isVisible.checked;
  isVisible.disabled = true;
  try {
    await setPublication(isPublic, profile.value || getCurrentProfileId());
    // Un catalogue masqué exprès ne sera pas rendu visible automatiquement.
    updateAccount({ pubOptOut: isPublic ? undefined : true });
    if (isPublic) {
      toast("🌍 Catalogue visible", "Les autres musiciens peuvent le voir dans l’onglet Musiciens");
    } else {
      toast("🔒 Catalogue masqué", "Il n’est plus visible");
    }
  } catch (error) {
    isVisible.checked = !isPublic;
    notify(describeError(error));
  }
  isVisible.disabled = false;
}

function drawState(container, { pid: publishedId }, redraw) {
  const { content, refs } = render("public-catalogue-state");
  const shown = findProfile(publishedId) || findProfile(getCurrentProfileId());
  refs.profile.textContent = shown?.name || "?";
  refs.counts.append(...describeTuneCounts(getProfileCatalogue(shown?.id)));
  mountWarning(refs, shown, redraw);

  const showDate = () => {
    const { pubAt, pubErr } = getAccount() || {};
    refs.date.textContent = describeLastPublication(pubAt);
    refs.failure.hidden = !pubErr;
  };
  showDate();
  refs.publish.addEventListener("click", async () => {
    refs.publish.disabled = true;
    refs.publish.textContent = "Publication…";
    try {
      await sendPublication();
      showDate();
      toast("🌍 Catalogue visible", "Les autres musiciens voient ta dernière version");
    } catch (error) {
      notify(`Publication impossible : ${describeError(error)}`);
    }
    refs.publish.disabled = false;
    refs.publish.textContent = PUBLISH_LABEL;
  });
  container.replaceChildren(content);
}

/** Prévient si le catalogue visible n'est pas celui du profil utilisé. */
function mountWarning(refs, shown, redraw) {
  const current = findProfile(getCurrentProfileId());
  const isAnotherProfile = shown !== current && listAccountProfiles().includes(current);
  if (!isAnotherProfile) {
    refs.warning.remove();
    return;
  }
  refs.warningText.textContent =
    `⚠️ Ton catalogue visible est celui du profil « ${shown.name} », ` +
    `pas celui que tu utilises (« ${current.name} »).`;
  refs.showCurrent.textContent = `Rendre « ${current.name} » visible à la place`;
  refs.showCurrent.addEventListener("click", async () => {
    refs.showCurrent.disabled = true;
    try {
      await publishCatalogue();
      toast("🌍 Catalogue visible", `Profil « ${current.name} »`);
      redraw();
    } catch (error) {
      notify(describeError(error));
      refs.showCurrent.disabled = false;
    }
  });
}

function describeLastPublication(date) {
  if (!date) return "Pas encore mis à jour depuis cet appareil";
  const day = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };
  return `Dernière mise à jour : ${new Date(date).toLocaleString("fr-FR", day)}`;
}
