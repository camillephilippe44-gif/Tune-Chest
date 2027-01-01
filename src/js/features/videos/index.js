/** Vidéos de cours : filmer le professeur, revoir au ralenti, joindre à un cours. */
import { provide } from "../../bridges/registry.js";
import { unfold } from "./folding-card.js";
import { isFilming } from "./filming-window.js";
import { createLessonVideos } from "./lesson-videos.js";
import { BEST, getVideoQuality, isBestUseful, setVideoQuality } from "./quality.js";
import { practiseOnline } from "./online/add-online.js";
import { listForFolder } from "./common-folder.js";
import { restoreFile } from "./new-video.js";
import { showVideos } from "./screen.js";
import { deleteVideo, listVideos } from "./storage.js";

provide({
  // Onglet « vid » (js/bridges/screens.js)
  showVideosScreen: showVideos,
  // js/bridges/videos.js et js/bridges/recorder.js
  videos: {
    createLessonVideos,
    isFilming,
    // js/bridges/tune.js
    practiseOnline,
    // js/bridges/storage-space.js
    list: listVideos,
    remove: deleteVideo,
    unfold,
    // js/bridges/common-folder.js
    listForFolder,
    restoreFile,
    // js/bridges/settings.js
    settings: { getVideoQuality, setVideoQuality, isBestUseful, BEST },
  },
});
