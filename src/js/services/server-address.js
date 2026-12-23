/** Serveur Supabase. Cette clé est publique : les droits de chacun sont vérifiés par le serveur. */
export const SERVER_URL = "https://qbbgiqxxfticktbypcxo.supabase.co";
export const SERVER_KEY = "sb_publishable_2C8bWVYD3F7GBuTh8SkiNw_ZEpNQ40L";

/** Adresse du temps réel. */
export const REALTIME_URL =
  `${SERVER_URL.replace(/^http/, "ws")}/realtime/v1/websocket` +
  `?apikey=${encodeURIComponent(SERVER_KEY)}&vsn=1.0.0`;
