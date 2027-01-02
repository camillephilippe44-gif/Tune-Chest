/** Départ, arrivée, aller ou aller-retour : les kilomètres se calculent dès que tout est choisi. */
import { measureRoad } from "../../../services/road-distance.js";
import { mountChoice } from "../../../shared/choice.js";
import { mountPlaceField } from "./place-field.js";

const RETURN = "2";
const ONE_WAY = "1";

export function mountTrip(refs, { from, to, isReturn, km, recentPlaces, onChange }) {
  const direction = mountChoice(refs.direction, isReturn ? RETURN : ONE_WAY, showDistance);
  const countWays = () => Number(direction.getValue());
  let oneWay = km ? km / countWays() : null;
  let isMeasured = false;
  let request = 0;
  const options = { recentPlaces, onChoose: measure, onType: forgetMeasure };
  const fromField = mountPlaceField(refs.from, refs.fromPlaces, { ...options, place: from });
  const toField = mountPlaceField(refs.to, refs.toPlaces, { ...options, place: to });
  refs.km.addEventListener("input", () => {
    const typed = Number(refs.km.value.replace(",", "."));
    oneWay = typed > 0 ? typed / countWays() : null;
    isMeasured = false;
    request++;
    refs.distanceHelp.textContent = "";
    onChange();
  });
  if (oneWay) refs.km.value = formatDistance(oneWay * countWays());

  return {
    setFrom(place) {
      fromField.setPlace(place);
      measure();
    },
    suggestArrival: toField.search,
    getValues: () => ({
      from: fromField.getPlace(),
      to: toField.getPlace(),
      isReturn: direction.getValue() === RETURN,
      km: oneWay ? Math.round(oneWay * countWays() * 10) / 10 : 0,
    }),
  };

  function showDistance() {
    refs.km.value = oneWay ? formatDistance(oneWay * countWays()) : "";
    onChange();
  }

  /** Un autre lieu est en train d'être écrit : l'ancienne distance ne vaut plus. */
  function forgetMeasure() {
    request++;
    refs.distanceHelp.textContent = "";
    if (!isMeasured) return;
    oneWay = null;
    isMeasured = false;
    showDistance();
  }

  async function measure() {
    const start = fromField.getPlace()?.c;
    const end = toField.getPlace()?.c;
    if (!start || !end) return;
    const current = ++request;
    refs.distanceHelp.textContent = "Calcul des kilomètres…";
    try {
      const distance = await measureRoad(start, end);
      if (current !== request) return;
      oneWay = distance;
      isMeasured = true;
      refs.distanceHelp.textContent = "Par la route la plus rapide. Tu peux corriger.";
      showDistance();
    } catch (error) {
      console.warn("Distance introuvable", error);
      if (current !== request) return;
      refs.distanceHelp.textContent = "Calcul impossible : écris les kilomètres.";
    }
  }
}

const formatDistance = (km) => String(Math.round(km * 10) / 10).replace(".", ",");
