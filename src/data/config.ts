export const SPOTIFY_API_BASE =
  import.meta.env.VITE_SPOTIFY_API_BASE ?? 'https://api.spotify.com/v1';

export const SPOTIFY_CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;

// Must exactly match a Redirect URI registered in your Spotify app settings.
// Falls back to the current origin (handy for local dev / previews).
export const SPOTIFY_REDIRECT_URI =
  import.meta.env.VITE_SPOTIFY_REDIRECT_URI ?? window.location.origin;

export const SPOTIFY_AUTH_BASE = 'https://accounts.spotify.com';

// Scopes for the whole app: reading the user's playlists (generator) plus
// Web Playback SDK streaming and playback control (player). One login covers
// both. Streaming/playback control require a Spotify Premium account.
export const SPOTIFY_SCOPES = [
  'playlist-read-private',
  'playlist-read-collaborative',
  'streaming',
  'user-read-private',
  'user-read-email',
  'user-modify-playback-state',
].join(' ');
