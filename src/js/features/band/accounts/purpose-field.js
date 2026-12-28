/**
 * « Concert ou répétition » : la date de l'agenda, ou le frais annexe (site internet…), auquel se
 * rattache un frais.
 */
import { addOptions, selectValue } from "../../../shared/dom.js";
import { translate } from "../../../bridges/common.js";
import { CONCERT, getCurrentDay, listEvents, REHEARSAL } from "../agenda/events.js";
import { openEventEditor } from "../agenda/event-editor.js";
import { listThemeNames } from "../settings/settings.js";
import { describeEvent } from "./parts.js";

const EVENT_PREFIX = "e:";
const THEME_PREFIX = "t:";
const NEW_TYPES = { "new-c": CONCERT, "new-r": REHEARSAL };

/**
 * `refs` : `{ purpose, purposeEvents, purposeThemes }`. `getSuggestion` rend `{ d: jour, lieu }`, pour
 * créer une date qui manque. `onChange` reçoit la date choisie, s'il y en a une.
 */
export function mountPurpose(refs, band, { eventId, theme, getSuggestion, onChange }) {
  const { purpose: select } = refs;
  let lastValue = "";
  fill();
  choose(eventId ? EVENT_PREFIX + eventId : theme ? THEME_PREFIX + theme : "");
  select.addEventListener("change", () => {
    const newType = NEW_TYPES[select.value];
    if (newType) createEvent(newType);
    else {
      lastValue = select.value;
      onChange(getEvent());
    }
  });
  return { getEvent, getValues, suggestForDay };

  function fill() {
    const { upcoming, past } = listEvents(band.ev, getCurrentDay());
    // Les plus proches d'aujourd'hui d'abord, passées comprises.
    const events = [...upcoming.slice(0, 1), ...past, ...upcoming.slice(1)];
    const themes = listThemeNames(band);
    if (theme && !themes.includes(theme)) themes.push(theme);
    refs.purposeEvents.replaceChildren();
    refs.purposeThemes.replaceChildren();
    addOptions(
      { add: (option) => refs.purposeEvents.append(option) },
      events.map((event) => ({ value: EVENT_PREFIX + event.id, label: describeEvent(event) })),
    );
    addOptions(
      { add: (option) => refs.purposeThemes.append(option) },
      themes.map((name) => ({ value: THEME_PREFIX + name, label: translate(name) })),
    );
  }

  function choose(value) {
    selectValue(select, value);
    lastValue = select.value;
  }

  /** La nouvelle date est choisie dès qu'elle est enregistrée. */
  function createEvent(type) {
    choose(lastValue);
    const known = new Set(band.ev.map(({ id }) => id));
    const useNewEvent = () => {
      const event = band.ev.find(({ id }) => !known.has(id));
      if (!event) return;
      fill();
      choose(EVENT_PREFIX + event.id);
      onChange(event);
    };
    openEventEditor(band, null, type, useNewEvent, getSuggestion());
  }

  /** Sans choix fait, prend la date de l'agenda qui tombe ce jour-là, s'il n'y en a qu'une. */
  function suggestForDay(day) {
    if (lastValue) return;
    const events = band.ev.filter(({ d }) => d === day);
    if (events.length !== 1) return;
    choose(EVENT_PREFIX + events[0].id);
    onChange(events[0]);
  }

  function getEvent() {
    return band.ev.find(({ id }) => EVENT_PREFIX + id === select.value);
  }
  function getValues() {
    const isTheme = select.value.startsWith(THEME_PREFIX);
    return {
      ev: getEvent()?.id || "",
      th: isTheme ? select.value.slice(THEME_PREFIX.length) : "",
    };
  }
}
