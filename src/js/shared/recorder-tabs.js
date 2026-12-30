/** Les deux écrans qui montrent mes enregistrements : Dictaphone, et « Audios » dans Apprendre. */
export const RECORDINGS_ONLY = "aud";
export const isRecorderTab = (tab) => tab === "dic" || tab === RECORDINGS_ONLY;
