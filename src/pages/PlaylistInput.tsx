import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Disc3 } from 'lucide-react';
import { extractPlaylistId, fetchPlaylist } from '../utils/spotify';
import { CURATED_PLAYLISTS } from '../data/curatedPlaylists';
import type { Song } from '../types';
import cards from '../assets/cards.jpeg';

interface PlaylistInputProps {
  onPlaylistLoad: (name: string, songs: Song[]) => void;
  isConnected: boolean;
  onConnect: () => void;
  authError: string | null;
  // Pre-fill the URL field — used when a curated-deck auto-import fails and we
  // fall back to the manual form with the same playlist already typed in.
  initialUrl?: string;
  initialError?: string | null;
}

export function PlaylistInput({
  onPlaylistLoad,
  isConnected,
  onConnect,
  authError,
  initialUrl = '',
  initialError = null,
}: PlaylistInputProps) {
  const [playlistUrl, setPlaylistUrl] = useState(initialUrl);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected) {
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      const playlistId = extractPlaylistId(playlistUrl);
      const { name, tracks } = await fetchPlaylist(playlistId);
      onPlaylistLoad(name, tracks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load playlist');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="gradient-text font-display text-3xl font-black uppercase tracking-tight sm:text-4xl">
            Blind Song Scanner
          </h1>
          <p className="mt-1 text-sm uppercase tracking-[0.3em] text-white/50">
            Card Generator
          </p>
          <Link
            to="/"
            className="mt-2 inline-block text-xs text-white/40 transition-colors hover:text-party-pink"
          >
            ← Home
          </Link>
        </div>

        <div className="surface px-5 py-6 sm:px-6">
          <p className="mb-5 text-sm text-white/70">
            Paste a Spotify playlist and we'll turn it into printable song cards
            — artist, title and year on the front, a QR code on the back.
          </p>

          {!isConnected ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={onConnect}
                className="btn-party w-full"
              >
                Connect Spotify
              </button>
              <p className="text-center text-xs text-white/50">
                Connect once to import your playlists.
              </p>
              {authError && (
                <p className="text-center text-sm text-party-pink">
                  {authError}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="playlist"
                  className="block text-sm font-semibold text-white/80"
                >
                  Playlist URL
                </label>
                <input
                  id="playlist"
                  type="text"
                  value={playlistUrl}
                  onChange={(e) => setPlaylistUrl(e.target.value)}
                  placeholder="spotify:playlist:... or URL"
                  className="mt-2 block w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-white/30 focus:border-party-pink focus:outline-none focus:ring-1 focus:ring-party-pink"
                />
                {error && (
                  <p className="mt-2 text-sm text-party-pink">{error}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading || !playlistUrl.trim()}
                className="btn-party w-full disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
              >
                {isLoading ? 'Loading…' : 'Import playlist'}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-white/10 pt-4">
            <p className="text-xs uppercase tracking-widest text-white/40">
              Supported formats
            </p>
            <ul className="mt-3 space-y-1 text-xs text-white/50">
              <li>• Spotify URL (https://open.spotify.com/playlist/...)</li>
              <li>• Spotify URI (spotify:playlist:...)</li>
              <li>• Playlist ID</li>
            </ul>
          </div>
        </div>

        <div className="mt-8">
          <p className="text-center text-xs uppercase tracking-widest text-white/40">
            Or start with a curated deck
          </p>
          <div className="mt-4 space-y-2">
            {CURATED_PLAYLISTS.map((playlist) => (
              <Link
                key={playlist.url}
                to={`/generate?playlist=${encodeURIComponent(playlist.url)}`}
                className="surface group flex items-center gap-3 px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-party-gold/50 hover:shadow-glow"
              >
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-party-gold/15 text-party-gold transition-colors group-hover:bg-party-gold/25">
                  <Disc3 className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-white">
                    {playlist.name}
                  </span>
                  <span className="block truncate text-xs text-white/50">
                    {playlist.blurb}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-8">
          <img
            src={cards}
            alt="Example of printed song cards with QR codes"
            className="mx-auto w-full max-w-lg rounded-2xl border border-white/10 shadow-glow"
          />
          <p className="mt-3 text-center text-xs text-white/40">
            Printed song cards with QR codes on the back
          </p>
        </div>
      </div>
    </div>
  );
}
