import { createPrivateLinks } from "./media.privateLink";

// Links to download the audio files of songs (see media.privateLink). Playing uses another link: toAudioStreamUrl.
export const { toUrl: toSongDownloadUrl, isValid: isValidSongLink } = createPrivateLinks("songs", "song-download-link");
