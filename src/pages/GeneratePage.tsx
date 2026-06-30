import { useState, useEffect } from 'react';
import { FileDown, ArrowLeft, Loader2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { SongTable } from '../components/SongTable';
import { PlaylistInput } from './PlaylistInput';
import {
  generatePDF,
  type PaperSize,
  type CardStyle,
} from '../utils/pdfGenerator';
import { extractPlaylistId, fetchPlaylist } from '../utils/spotify';
import { createBlurredArtDataUrl } from '../utils/image';
import QRCode from 'qrcode';
import type { Song } from '../types';
import { useDebouncedCallback } from 'use-debounce';

interface GeneratePageProps {
  authError: string | null;
  connected: boolean;
}

// Songs per generated PDF. Larger playlists are split across several files so
// no single document grows big enough to exhaust the browser's memory while
// jsPDF builds it in one string. The first file carries the rules leaflet.
const SONGS_PER_PDF = 300;

// The card-style choices, shared by the Front and Back toggles.
const STYLE_OPTIONS = [
  ['plain', 'Plain'],
  ['flair', 'Flair'],
  ['art', 'Album art'],
] as const;

const TOGGLE_BASE =
  'relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-party-pink focus-visible:ring-offset-2 focus-visible:ring-offset-nightdark';
const KNOB_BASE =
  'inline-block h-4 w-4 transform rounded-full bg-white transition-transform';

export function GeneratePage({ authError, connected }: GeneratePageProps) {
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDescription, setPlaylistDescription] = useState('');
  // The generator always opens on the picker; loading or continuing a deck
  // switches to the editable card view.
  const [view, setView] = useState<'picker' | 'deck'>('picker');
  const [frontStyle, setFrontStyle] = useState<CardStyle>('flair');
  const [backStyle, setBackStyle] = useState<CardStyle>('flair');
  const [backdropArtUrl, setBackdropArtUrl] = useState<string | null>(null);
  const [backdropBlur, setBackdropBlur] = useState(12);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewQr, setPreviewQr] = useState<string | null>(null);
  const [portrait, setPortrait] = useState(true);
  const [paperSize, setPaperSize] = useState<PaperSize>('a4');
  const [songLimit, setSongLimit] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // A curated deck from the landing page arrives as ?playlist=<url>. When the
  // user is connected we import it automatically; otherwise PlaylistInput's
  // connect screen shows and the OAuth round-trip returns to this same URL.
  const [searchParams, setSearchParams] = useSearchParams();
  const playlistParam = searchParams.get('playlist');
  // Start in the loading state when an import is about to run so the manual
  // form never flashes first.
  const [importing, setImporting] = useState(
    () => !!playlistParam && connected,
  );
  const [importError, setImportError] = useState<string | null>(null);

  // How many songs actually go into the PDF. Large playlists are capped so the
  // generated document (every tile embeds a QR, and album art embeds a PNG)
  // doesn't exhaust the browser's memory mid-render.
  const effectiveLimit = Math.min(songLimit ?? songs.length, songs.length);
  const limitedSongs = songs.slice(0, effectiveLimit);
  // How many PDFs the current selection will download.
  const fileCount = Math.max(1, Math.ceil(effectiveLimit / SONGS_PER_PDF));

  // Unique album covers (from the included songs), used to pick the QR-side
  // background.
  const albumArts = Array.from(
    new Set(
      limitedSongs.map((s) => s.albumArtUrl).filter((u): u is string => !!u),
    ),
  );
  const selectedArt = backdropArtUrl ?? albumArts[0] ?? null;
  // Card aspect (width / height): square is 1, portrait is taller.
  const previewAspect = portrait ? 6 / 9 : 1;

  // Regenerate the blurred backdrop preview (debounced) as the slider moves.
  const regenPreview = useDebouncedCallback(
    (url: string, blur: number, aspect: number) => {
      createBlurredArtDataUrl(url, aspect, blur)
        .then(setPreviewUrl)
        .catch(() => setPreviewUrl(null));
    },
    120,
  );

  useEffect(() => {
    if (backStyle === 'art' && selectedArt) {
      regenPreview(selectedArt, backdropBlur, previewAspect);
    }
  }, [backStyle, selectedArt, backdropBlur, previewAspect, regenPreview]);

  // A sample QR (first track) for the preview.
  useEffect(() => {
    const first = songs[0];
    if (!first) return;
    const url = first.spotifyUri.replace(
      'spotify:track:',
      'https://open.spotify.com/track/',
    );
    QRCode.toDataURL(url, { margin: 1, width: 220 })
      .then(setPreviewQr)
      .catch(() => {});
  }, [songs]);

  useEffect(() => {
    const storedSongs = localStorage.getItem('songs');
    if (storedSongs !== null) {
      setSongs(JSON.parse(storedSongs));
    }
    setPlaylistName(localStorage.getItem('playlistName') ?? '');
    setPlaylistDescription(localStorage.getItem('playlistDescription') ?? '');
  }, []);

  // Auto-import a curated deck linked from the landing page. Attempted once per
  // URL; on failure we fall back to the manual form with the URL pre-filled.
  useEffect(() => {
    if (!playlistParam || !connected) return;

    let cancelled = false;
    setImporting(true);
    setImportError(null);
    (async () => {
      try {
        const { name, description, tracks } = await fetchPlaylist(
          extractPlaylistId(playlistParam),
        );
        if (cancelled) return;
        localStorage.setItem('songs', JSON.stringify(tracks));
        localStorage.setItem('playlistName', name);
        localStorage.setItem('playlistDescription', description);
        setPlaylistName(name);
        setPlaylistDescription(description);
        setSongs(tracks);
        setView('deck');
        // Drop the param so a refresh doesn't re-import the deck.
        setSearchParams({}, { replace: true });
      } catch (err) {
        if (!cancelled) {
          setImportError(
            err instanceof Error ? err.message : 'Failed to load playlist',
          );
        }
      } finally {
        if (!cancelled) setImporting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [playlistParam, connected, setSearchParams]);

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

  const handlePlaylistLoad = (
    name: string,
    description: string,
    newSongs: Song[],
  ) => {
    saveSongsDebounced(newSongs);
    localStorage.setItem('playlistName', name);
    localStorage.setItem('playlistDescription', description);
    setPlaylistName(name);
    setPlaylistDescription(description);
    setSongs(newSongs);
    setView('deck');
  };

  if (importing) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4">
        <Loader2 className="h-10 w-10 animate-spin text-party-pink" />
        <p className="text-sm text-white/60">Loading playlist…</p>
      </div>
    );
  }

  // Always open on the picker; only show the deck once one is loaded and the
  // user has chosen to view it (via import or the Continue shortcut).
  if (view !== 'deck' || songs.length === 0) {
    return (
      <PlaylistInput
        onPlaylistLoad={handlePlaylistLoad}
        isConnected={connected}
        authError={authError}
        initialUrl={playlistParam ?? ''}
        initialError={importError}
        savedPlaylistName={playlistName}
        savedSongCount={songs.length}
        onContinue={() => setView('deck')}
      />
    );
  }

  const handleGeneratePDF = async () => {
    setPdfError(null);
    setGenerating(true);
    try {
      // Split large playlists into separate files of SONGS_PER_PDF tracks each.
      // The first file carries the rules leaflet; later ones are tiles only.
      const chunks: Song[][] = [];
      for (let i = 0; i < limitedSongs.length; i += SONGS_PER_PDF) {
        chunks.push(limitedSongs.slice(i, i + SONGS_PER_PDF));
      }
      const multiple = chunks.length > 1;

      for (let part = 0; part < chunks.length; part++) {
        const pdf = await generatePDF(chunks[part], {
          frontStyle,
          backStyle,
          playlistName,
          portrait,
          paperSize,
          backdropArtUrl: backdropArtUrl ?? undefined,
          backdropBlur,
          includeLeaflet: part === 0,
        });
        const name = multiple
          ? `blind-song-scanner-tiles-part-${part + 1}.pdf`
          : 'blind-song-scanner-tiles.pdf';
        pdf.save(name);
      }
    } catch (error) {
      console.error('Error generating PDF:', error);
      setPdfError(
        'Could not generate the PDF — the playlist may be too large for the browser to render at once. Try lowering the song count.',
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-8 text-center">
          <Link to="/" className="inline-block transition hover:opacity-80">
            <h1 className="gradient-text font-display text-3xl font-black uppercase tracking-tight sm:text-4xl">
              Blind Song Scanner
            </h1>
            <p className="mt-1 text-sm uppercase tracking-[0.3em] text-white/50">
              Card Generator
            </p>
          </Link>
        </div>

        {playlistName && (
          <div className="mb-6 text-center">
            <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
              {playlistName}
            </h2>
            {playlistDescription && (
              <p className="mx-auto mt-2 max-w-2xl text-sm text-white/60">
                {playlistDescription}
              </p>
            )}
          </div>
        )}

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
          card size for your box. Pick a style for the front and the QR back
          independently — "Plain", "Flair" (white with colourful corner accents,
          easy on ink) or "Album art" — and "Portrait" for taller
          playing-card-shaped cards.
        </div>

        <div className="surface p-3 sm:p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setView('picker')}
                className="inline-flex items-center text-sm text-white/60 transition-colors hover:text-white"
              >
                <ArrowLeft className="mr-1 h-4 w-4" />
                Playlists
              </button>
              <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                Your tracks
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              {(
                [
                  ['Front', frontStyle, setFrontStyle],
                  ['Back', backStyle, setBackStyle],
                ] as const
              ).map(([label, value, onChange]) => (
                <div key={label} className="inline-flex items-center gap-2">
                  <span className="hidden text-sm text-white/60 sm:inline">
                    {label}
                  </span>
                  <div className="inline-flex overflow-hidden rounded-full border border-white/15 text-xs sm:text-sm">
                    {STYLE_OPTIONS.map(([v, l]) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => onChange(v)}
                        className={`px-3 py-1.5 font-semibold transition-colors ${
                          value === v
                            ? 'bg-party-pink text-night'
                            : 'text-white/60 hover:bg-white/5'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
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
              <div className="inline-flex items-center gap-2">
                <span className="hidden text-sm text-white/60 sm:inline">
                  Songs
                </span>
                <input
                  type="number"
                  min={1}
                  max={songs.length}
                  value={effectiveLimit}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setSongLimit(
                      Number.isFinite(n)
                        ? Math.max(1, Math.min(Math.round(n), songs.length))
                        : songs.length,
                    );
                  }}
                  className="w-16 rounded-full border border-white/15 bg-transparent px-3 py-1.5 text-center text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-party-pink"
                />
                <span className="text-xs text-white/40">
                  of {songs.length}
                  {fileCount > 1 && (
                    <span className="text-party-gold">
                      {' '}
                      · {fileCount} files
                    </span>
                  )}
                </span>
              </div>
              <button
                onClick={handleGeneratePDF}
                disabled={generating}
                className="btn-party px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
              >
                {generating ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <FileDown className="h-5 w-5" />
                )}
                <span className="hidden sm:inline">
                  {generating
                    ? `Generating…${fileCount > 1 ? ` (${fileCount} files)` : ''}`
                    : `Generate PDF${fileCount > 1 ? ` (${fileCount})` : ''}`}
                </span>
                <span className="sm:hidden">{generating ? '…' : 'PDF'}</span>
              </button>
            </div>
          </div>

          {importError && (
            <div className="mb-4 rounded-lg border border-party-pink/40 bg-party-pink/10 px-3 py-2 text-xs text-party-pink sm:text-sm">
              Couldn't load that playlist: {importError}. Showing your previous
              deck instead.
            </div>
          )}

          {pdfError && (
            <div className="mb-4 rounded-lg border border-party-pink/40 bg-party-pink/10 px-3 py-2 text-xs text-party-pink sm:text-sm">
              {pdfError}
            </div>
          )}

          {(effectiveLimit < songs.length ||
            effectiveLimit > SONGS_PER_PDF) && (
            <div className="mb-4 rounded-lg border border-party-gold/30 bg-party-gold/5 px-3 py-2 text-xs text-party-gold sm:text-sm">
              {effectiveLimit < songs.length &&
                `Only the first ${effectiveLimit} of ${songs.length} tracks will be included. `}
              {effectiveLimit > SONGS_PER_PDF &&
                `This downloads ${Math.ceil(
                  effectiveLimit / SONGS_PER_PDF,
                )} PDFs of up to ${SONGS_PER_PDF} tracks each — the rules leaflet is on the first one. Allow multiple downloads if your browser asks.`}
            </div>
          )}

          {backStyle === 'art' && albumArts.length > 0 && (
            <div className="mb-6 flex flex-col gap-6 border-t border-white/10 pt-4 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1 space-y-4">
                <div>
                  <p className="mb-3 text-sm text-white/60">
                    QR-side background{' '}
                    <span className="text-white/40">
                      — album art behind the QR codes
                    </span>
                  </p>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {albumArts.map((url) => {
                      const selected = selectedArt === url;
                      return (
                        <button
                          key={url}
                          type="button"
                          onClick={() => setBackdropArtUrl(url)}
                          aria-pressed={selected}
                          className={`relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg ring-2 transition ${
                            selected
                              ? 'ring-party-pink'
                              : 'ring-transparent hover:ring-white/30'
                          }`}
                        >
                          <img
                            src={url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="blur"
                    className="flex items-center justify-between text-sm text-white/60"
                  >
                    <span>Blur</span>
                    <span className="text-white/40">{backdropBlur}px</span>
                  </label>
                  <input
                    id="blur"
                    type="range"
                    min={0}
                    max={30}
                    value={backdropBlur}
                    onChange={(e) => setBackdropBlur(Number(e.target.value))}
                    className="mt-2 w-full accent-party-pink"
                  />
                </div>
              </div>

              <div className="flex flex-col items-center gap-2">
                <span className="text-xs uppercase tracking-widest text-white/40">
                  QR side preview
                </span>
                <div
                  className="relative overflow-hidden rounded-xl bg-[#14141a]"
                  style={{ width: 150, height: 150 / previewAspect }}
                >
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-black/30" />
                  <div
                    className="absolute rounded-2xl border-[5px] border-[#1DB954]"
                    style={{ inset: '7%' }}
                  />
                  <div
                    className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md bg-white p-1"
                    style={{ width: '70%', aspectRatio: '1 / 1' }}
                  >
                    {previewQr && (
                      <img src={previewQr} alt="" className="h-full w-full" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <SongTable songs={songs} onEdit={handleEdit} />
        </div>
      </div>
    </div>
  );
}
