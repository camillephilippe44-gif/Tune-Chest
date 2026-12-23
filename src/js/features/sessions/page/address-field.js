/** Champ « Adresse » : la cherche et retient sa position, pour la carte. */
import { selectValue } from "../../../shared/dom.js";
import { notify } from "../../../bridges/common.js";
import { createNote, render } from "../templates.js";
import { findAddresses } from "./geocoding.js";

const MIN_QUERY_LENGTH = 4;

/**
 * `refs` : éléments du formulaire. La fonction fillRegions met la liste des régions à jour.
 * Rend une fonction qui donne la position trouvée, ou `null`.
 */
export function watchAddress(refs, session, fillRegions) {
  const { address, searchAddress, addressResults, addressStatus, country, town } = refs;
  const isKnown = session && session.lat != null;
  let position = isKnown ? { lat: session.lat, lon: session.lon } : null;
  addressStatus.textContent = position ? "📍 Position trouvée." : "";

  // Une adresse changée à la main n'a plus de position connue.
  address.addEventListener("input", () => {
    position = null;
    addressStatus.textContent = "";
  });

  const choose = (found) => {
    position = { lat: found.lat, lon: found.lon };
    address.value = found.label;
    if (found.town) town.value = found.town;
    selectValue(country, found.country);
    fillRegions(found.region);
    addressResults.replaceChildren();
    addressStatus.textContent = "📍 Position trouvée : la carte s’affichera.";
  };

  searchAddress.addEventListener("click", async () => {
    const query = address.value.trim();
    if (query.length < MIN_QUERY_LENGTH) {
      notify("Tape une adresse.");
      return;
    }
    addressResults.replaceChildren(createNote("Recherche…"));
    addressResults.replaceChildren(...(await search(query, country.value, choose)));
  });

  return () => position;
}

async function search(query, country, onChoice) {
  try {
    const addresses = await findAddresses(query, country);
    if (addresses.length) return addresses.map((address) => createResult(address, onChoice));
  } catch (error) {
    console.warn("Recherche d'adresse impossible", error);
    return [createNote("Recherche d’adresse impossible pour le moment.")];
  }
  return [createNote("Adresse introuvable. Vérifie le pays choisi, ou ajoute la ville.")];
}

function createResult(address, onChoice) {
  const { result } = render("address-result").refs;
  result.textContent = address.label;
  result.addEventListener("click", () => onChoice(address));
  return result;
}
