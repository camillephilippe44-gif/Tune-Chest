/** Vidéos de cours : filmer le professeur, revoir au ralenti, joindre à un cours. */
import { provide } from "../../bridges/registry.js";
import { isFilming } from "./filming-window.js";
import { createLessonVideos } from "./lesson-videos.js";
import { BEST, getVideoQuality, isBestUseful, setVideoQuality } from "./quality.js";
import { showVideos } from "./screen.js";

provide({
  // Onglet « vid » (js/bridges/screens.js)
  showVideosScreen: showVideos,
  // js/bridges/videos.js et js/bridges/recorder.js
  videos: {
    createLessonVideos,
    isFilming,
    // js/bridges/settings.js
    settings: { getVideoQuality, setVideoQuality, isBestUseful, BEST },
  },
});
