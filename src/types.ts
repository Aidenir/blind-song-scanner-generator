export interface Song {
  title: string;
  artist: string;
  year: number;
  spotifyUri: string;
  albumArtUrl?: string;
}

export interface SpotifyTrack {
  name: string;
  artists: { name: string }[];
  album: {
    release_date: string;
    images: { url: string; width: number; height: number }[];
  };
  uri: string;
}
