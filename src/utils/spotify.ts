import { SPOTIFY_API_BASE } from '../data/config.ts';
import { getAccessToken } from './spotifyAuth.ts';
import type { Song, SpotifyTrack } from '../types.ts';

interface PlaylistTracksPage {
  items: { track: SpotifyTrack | null }[];
  // URL of the next page of results, or null once there are no more.
  next: string | null;
}

export function extractPlaylistId(url: string): string {
  const patterns = [
    /spotify:playlist:([a-zA-Z0-9]+)/, // Spotify URI
    /playlist\/([a-zA-Z0-9]+)/, // Web URL
    /^([a-zA-Z0-9]+)$/, // Direct ID
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }

  throw new Error('Invalid Spotify playlist URL or ID');
}

export interface Playlist {
  name: string;
  tracks: Song[];
}

// Fetches the playlist's name and all of its tracks.
export async function fetchPlaylist(playlistId: string): Promise<Playlist> {
  const [name, tracks] = await Promise.all([
    fetchPlaylistName(playlistId),
    fetchPlaylistTracks(playlistId),
  ]);
  return { name, tracks };
}

async function fetchPlaylistName(playlistId: string): Promise<string> {
  const token = await getAccessToken();
  const response = await fetch(
    `${SPOTIFY_API_BASE}/playlists/${playlistId}?fields=name`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error('Failed to fetch playlist data');
  }

  const data: { name: string } = await response.json();
  return data.name;
}

async function fetchPlaylistTracks(playlistId: string): Promise<Song[]> {
  const token = await getAccessToken();

  // Spotify returns at most 100 tracks per request, so page through the `next`
  // links until there are none left to gather every track.
  const fields =
    'items(track(uri,name,artists(name),album(release_date,images))),next';
  let url: string | null =
    `${SPOTIFY_API_BASE}/playlists/${playlistId}/tracks?fields=${fields}&limit=100`;

  const songs: Song[] = [];
  while (url) {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch playlist data');
    }

    const page: PlaylistTracksPage = await response.json();
    for (const item of page.items) {
      if (item.track) {
        songs.push(toSong(item.track));
      }
    }
    url = page.next;
  }

  return songs;
}

function toSong(track: SpotifyTrack): Song {
  return {
    title: track.name,
    artist: track.artists[0].name,
    year: parseInt(track.album.release_date.substring(0, 4), 10),
    spotifyUri: track.uri,
    albumArtUrl: pickAlbumArtUrl(track.album.images),
  };
}

// Spotify returns album images sorted largest-first. We use a medium-sized
// source image — plenty for a small tile background, and lighter to fetch.
function pickAlbumArtUrl(
  images: { url: string; width: number; height: number }[],
): string | undefined {
  if (!images || images.length === 0) {
    return undefined;
  }
  const middle = images[Math.floor(images.length / 2)];
  return (middle ?? images[0]).url;
}
