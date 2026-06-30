import { Link } from 'react-router-dom';
import { FileDown, QrCode, Disc3, ListMusic } from 'lucide-react';
import { CURATED_PLAYLISTS } from '../data/curatedPlaylists';

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-16 sm:py-24">
      {/* Decorative floating discs */}
      <Disc3 className="pointer-events-none absolute -left-10 top-24 h-40 w-40 text-party-pink/15 animate-floaty" />
      <Disc3
        className="pointer-events-none absolute -right-12 bottom-24 h-56 w-56 text-party-cyan/10 animate-floaty"
        style={{ animationDelay: '2s' }}
      />

      <div className="relative mx-auto w-full max-w-4xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
          <span className="h-2 w-2 rounded-full bg-party-pink animate-pulse" />
          The name-that-tune party game
        </span>

        <h1 className="mt-8 font-display text-5xl font-black leading-[0.95] sm:text-8xl">
          <span className="gradient-text">BLIND SONG</span>
          <br />
          <span className="text-white">SCANNER</span>
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-base text-white/70 sm:text-lg">
          Turn any Spotify playlist into a deck of printable song cards. Scan,
          blast the track, and race to build your music timeline. Loud,
          colourful, slightly chaotic.
        </p>

        <div className="mt-14 grid gap-6 text-left sm:grid-cols-2">
          <Link
            to="/generate"
            className="surface group relative overflow-hidden p-7 transition-all hover:-translate-y-1 hover:border-party-pink/50 hover:shadow-glow"
          >
            <div className="absolute -right-6 -top-6 font-display text-8xl font-black text-white/[0.06] transition-colors group-hover:text-party-pink/20">
              1
            </div>
            <FileDown className="h-8 w-8 text-party-pink" />
            <h2 className="mt-5 font-display text-2xl font-bold">
              Make the deck
            </h2>
            <p className="mt-2 text-sm text-white/60">
              Paste a playlist, grab a print-ready PDF of song cards plus a
              fold-up rules leaflet. Print double-sided, cut, done.
            </p>
            <span className="mt-5 inline-block font-display font-bold gradient-text">
              Generate tiles →
            </span>
          </Link>

          <Link
            to="/play"
            className="surface group relative overflow-hidden p-7 transition-all hover:-translate-y-1 hover:border-party-cyan/50 hover:shadow-glow-cyan"
          >
            <div className="absolute -right-6 -top-6 font-display text-8xl font-black text-white/[0.06] transition-colors group-hover:text-party-cyan/20">
              2
            </div>
            <QrCode className="h-8 w-8 text-party-cyan" />
            <h2 className="mt-5 font-display text-2xl font-bold">
              Drop the needle
            </h2>
            <p className="mt-2 text-sm text-white/60">
              Scan a card and the song plays instantly — no peeking. Slot it
              into your timeline, then flip to see if you nailed the year.
            </p>
            <span className="mt-5 inline-block font-display font-bold text-party-cyan">
              Open the player →
            </span>
          </Link>
        </div>

        <div className="mt-16 text-left">
          <div className="flex items-center justify-center gap-2 text-center">
            <ListMusic className="h-5 w-5 text-party-gold" />
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white sm:text-2xl">
              Start with a curated deck
            </h2>
          </div>
          <p className="mt-2 text-center text-sm text-white/50">
            Skip the search — tap a playlist and we'll load it into the
            generator for you.
          </p>

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            {CURATED_PLAYLISTS.map((playlist) => (
              <Link
                key={playlist.url}
                to={`/generate?playlist=${encodeURIComponent(playlist.url)}`}
                className="surface group flex items-center gap-4 p-5 transition-all hover:-translate-y-0.5 hover:border-party-gold/50 hover:shadow-glow"
              >
                {playlist.imageUrl ? (
                  <img
                    src={playlist.imageUrl}
                    alt=""
                    className="h-14 w-14 flex-shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-party-gold/15 text-party-gold transition-colors group-hover:bg-party-gold/25">
                    <Disc3 className="h-7 w-7" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block font-display text-base font-bold leading-snug text-white">
                    {playlist.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-white/50">
                    {playlist.blurb}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>

        <p className="mt-12 text-xs text-white/40">
          Connect your Spotify account once for both steps. Playing tracks needs
          Spotify Premium.
        </p>
      </div>
    </div>
  );
}
