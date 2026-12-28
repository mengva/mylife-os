interface NamedTrack {
  title: string
  fileName: string
  song: { title: string }
}

/**
 * The second line of a track. An audio file without a title of its own is called like its song: then
 * the name of the file tells it apart from the other files of that song.
 */
export const trackDetail = ({ title, fileName, song }: NamedTrack): string => (title === song.title ? fileName : song.title)
