import { useState, useEffect } from 'react';
import { FileDown, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SongTable } from '../components/SongTable';
import { WarningPopUp } from '../components/WarningPopUp.tsx';
import { PlaylistInput } from './PlaylistInput';
import {
  generatePDF,
  type PaperSize,
  type CardStyle,
} from '../utils/pdfGenerator';
import { isConnected, redirectToSpotifyLogin } from '../utils/spotifyAuth';
import type { Song } from '../types';
import { useDebouncedCallback } from 'use-debounce';

interface GeneratePageProps {
  authError: string | null;
}

const TOGGLE_BASE =
  'relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-party-pink focus-visible:ring-offset-2 focus-visible:ring-offset-nightdark';
const KNOB_BASE =
  'inline-block h-4 w-4 transform rounded-full bg-white transition-transform';

export function GeneratePage({ authError }: GeneratePageProps) {
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlistName, setPlaylistName] = useState('');
  const [showBackWarning, setShowBackWarning] = useState(false);
  const [cardStyle, setCardStyle] = useState<CardStyle>('plain');
  const [portrait, setPortrait] = useState(false);
  const [paperSize, setPaperSize] = useState<PaperSize>('a4');
  const connected = isConnected();

  useEffect(() => {
    const storedSongs = localStorage.getItem('songs');
    if (storedSongs !== null) {
      setSongs(JSON.parse(storedSongs));
    }
    setPlaylistName(localStorage.getItem('playlistName') ?? '');
  }, []);

  const saveSongsDebounced = useDebouncedCallback((songs: Song[]) => {
    localStorage.setItem('songs', JSON.stringify(songs));
  }, 500);

  const handleEdit = (
    index: number,
    field: keyof Song,
    value: string | number,
  ) => {
    const newSongs = [...songs];
    newSongs[index] = { ...newSongs[index], [field]: value };
    saveSongsDebounced(newSongs);
    setSongs(newSongs);
  };

  const handlePlaylistLoad = (name: string, newSongs: Song[]) => {
    saveSongsDebounced(newSongs);
    localStorage.setItem('playlistName', name);
    setPlaylistName(name);
    setSongs(newSongs);
  };

  const handleBack = () => {
    setShowBackWarning(false);
    localStorage.removeItem('songs');
    localStorage.removeItem('playlistName');
    setPlaylistName('');
    setSongs([]);
  };

  if (songs.length === 0) {
    return (
      <PlaylistInput
        onPlaylistLoad={handlePlaylistLoad}
        isConnected={connected}
        onConnect={redirectToSpotifyLogin}
        authError={authError}
      />
    );
  }

  const handleGeneratePDF = async () => {
    try {
      const pdf = await generatePDF(songs, {
        cardStyle,
        playlistName,
        portrait,
        paperSize,
      });
      pdf.save('blind-song-scanner-tiles.pdf');
    } catch (error) {
      console.error('Error generating PDF:', error);
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      {showBackWarning && (
        <WarningPopUp
          onCancel={() => setShowBackWarning(false)}
          onContinue={handleBack}
          message="Going back will lose your changes to the track data. Are you sure?"
        />
      )}
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-8 text-center">
          <h1 className="gradient-text font-display text-3xl font-black uppercase tracking-tight sm:text-4xl">
            Blind Song Scanner
          </h1>
          <p className="mt-1 text-sm uppercase tracking-[0.3em] text-white/50">
            Card Generator
          </p>
          <Link
            to="/"
            className="mt-2 inline-block text-xs text-white/40 transition-colors hover:text-party-pink sm:text-sm"
          >
            ← Home
          </Link>
        </div>

        <div className="surface mb-4 p-4 text-xs text-white/60 sm:text-sm">
          Edit the song info below if needed.
          <span className="font-bold text-party-gold">
            &nbsp;Double-check the year — it comes from the album, so mistakes
            slip in easily.&nbsp;
          </span>
          <br />
          Hit "Generate PDF" for printable cards (song info on the front, QR on
          the back). Print double-sided and{' '}
          <span className="font-bold text-white">
            flip on the long edge
          </span>{' '}
          (not the short edge) so each QR lines up behind its song. The first
          sheet is a fold-up rules leaflet — cut it out and fold it twice to
          card size for your box. Pick a card style — "Plain", "Flair" (white
          with colourful corner accents, easy on ink) or "Album art" — and
          "Portrait" for taller playing-card-shaped cards.
        </div>

        <div className="surface p-3 sm:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowBackWarning(true)}
                className="inline-flex items-center text-sm text-white/60 transition-colors hover:text-white"
              >
                <ArrowLeft className="mr-1 h-4 w-4" />
                Back
              </button>
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                Your tracks
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <div className="inline-flex items-center gap-2">
                <span className="hidden text-sm text-white/60 sm:inline">
                  Style
                </span>
                <div className="inline-flex overflow-hidden rounded-full border border-white/15 text-xs sm:text-sm">
                  {(
                    [
                      ['plain', 'Plain'],
                      ['flair', 'Flair'],
                      ['art', 'Album art'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setCardStyle(value)}
                      className={`px-3 py-1.5 font-semibold transition-colors ${
                        cardStyle === value
                          ? 'bg-party-pink text-night'
                          : 'text-white/60 hover:bg-white/5'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="inline-flex cursor-pointer select-none items-center gap-2">
                <span className="text-sm text-white/60">Portrait</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={portrait}
                  onClick={() => setPortrait((v) => !v)}
                  className={`${TOGGLE_BASE} ${portrait ? 'bg-party-pink' : 'bg-white/15'}`}
                >
                  <span
                    className={`${KNOB_BASE} ${portrait ? 'translate-x-6' : 'translate-x-1'}`}
                  />
                </button>
              </label>
              <div className="inline-flex items-center gap-2">
                <span className="hidden text-sm text-white/60 sm:inline">
                  Paper
                </span>
                <div className="inline-flex overflow-hidden rounded-full border border-white/15 text-xs sm:text-sm">
                  {(['a4', 'letter'] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setPaperSize(size)}
                      className={`px-3 py-1.5 font-semibold transition-colors ${
                        paperSize === size
                          ? 'bg-party-pink text-night'
                          : 'text-white/60 hover:bg-white/5'
                      }`}
                    >
                      {size === 'a4' ? 'A4' : 'Letter'}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleGeneratePDF}
                className="btn-party px-4 py-2 text-sm"
              >
                <FileDown className="h-5 w-5" />
                <span className="hidden sm:inline">Generate PDF</span>
                <span className="sm:hidden">PDF</span>
              </button>
            </div>
          </div>

          <SongTable songs={songs} onEdit={handleEdit} />
        </div>
      </div>
    </div>
  );
}
