import { useState, useEffect } from 'react';
import { FileDown, ArrowLeft } from 'lucide-react';
import { SongTable } from './components/SongTable';
import { WarningPopUp } from './components/WarningPopUp.tsx';
import { PlaylistInput } from './pages/PlaylistInput';
import { generatePDF, type PaperSize } from './utils/pdfGenerator';
import {
  handleAuthRedirect,
  isConnected,
  redirectToSpotifyLogin,
} from './utils/spotifyAuth';
import type { Song } from './types';
import { useDebouncedCallback } from 'use-debounce';

function App() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlistName, setPlaylistName] = useState('');
  const [showBackWarning, setShowBackWarning] = useState(false);
  const [useAlbumArt, setUseAlbumArt] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const [paperSize, setPaperSize] = useState<PaperSize>('a4');
  const [connected, setConnected] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const storedSongs = localStorage.getItem('songs');
    if (storedSongs !== null) {
      setSongs(JSON.parse(storedSongs));
    }
    setPlaylistName(localStorage.getItem('playlistName') ?? '');
  }, []);

  useEffect(() => {
    handleAuthRedirect()
      .catch((err) =>
        setAuthError(
          err instanceof Error ? err.message : 'Spotify authorization failed',
        ),
      )
      .finally(() => setConnected(isConnected()));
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

  const handleBackWarning = () => {
    setShowBackWarning(true);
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
        useAlbumArt,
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
    <div className="min-h-screen bg-gradient-to-br from-[#1DB954]/10 via-white to-[#1DB954]/5 py-4 sm:py-8 px-2 sm:px-6 lg:px-8">
      {showBackWarning && (
        <WarningPopUp
          onCancel={() => setShowBackWarning(false)}
          onContinue={handleBack}
          message="Going back will lose your changes to the track data. Are you sure?"
        />
      )}
      <div className="w-full max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-[#1DB954] to-[#1ed760]">
            Blind Song Scanner
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">Generator</p>
        </div>
        <div className="mb-4 text-xs sm:text-sm text-gray-500 bg-white rounded-lg shadow-lg p-3 sm:p-4">
          Edit the song information below if necessary.
          <span className="font-bold text-red-800">
            &nbsp;Check especially carefully that the year is correct!&nbsp;
          </span>
          Because the year is extracted from the song's album, mistakes easily
          happen. <br />
          Click "Generate PDF" to create printable song tiles, with the song
          information on the front and a QR code on the back. Print
          double-sided and{' '}
          <span className="font-bold">flip on the long edge</span> (not the
          short edge) so each QR code lines up behind its own song. The first
          sheet is a fold-up rules leaflet — cut it out and fold it twice down to
          card size so it tucks into your card box. <br />
          Enable "Album art background" to print each song's album cover behind
          the song information, or "Portrait cards" for a taller playing-card
          shape instead of squares.
        </div>
        <div className="bg-white rounded-lg shadow-lg p-3 sm:p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <button
                onClick={handleBackWarning}
                className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back
              </button>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                Imported tracks
              </h1>
            </div>
            <div className="flex items-center gap-3 sm:gap-4">
              <label className="inline-flex items-center cursor-pointer select-none gap-2">
                <span className="hidden sm:inline text-sm text-gray-600">
                  Album art background
                </span>
                <span className="sm:hidden text-xs text-gray-600">
                  Album art
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={useAlbumArt}
                  onClick={() => setUseAlbumArt((v) => !v)}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1DB954] ${
                    useAlbumArt ? 'bg-[#1DB954]' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      useAlbumArt ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </label>
              <label className="inline-flex items-center cursor-pointer select-none gap-2">
                <span className="hidden sm:inline text-sm text-gray-600">
                  Portrait cards
                </span>
                <span className="sm:hidden text-xs text-gray-600">Portrait</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={portrait}
                  onClick={() => setPortrait((v) => !v)}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1DB954] ${
                    portrait ? 'bg-[#1DB954]' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      portrait ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </label>
              <div className="inline-flex items-center gap-2">
                <span className="hidden sm:inline text-sm text-gray-600">
                  Paper
                </span>
                <div className="inline-flex rounded-md border border-gray-300 overflow-hidden text-xs sm:text-sm">
                  {(['a4', 'letter'] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setPaperSize(size)}
                      className={`px-2 sm:px-3 py-1 transition-colors ${
                        paperSize === size
                          ? 'bg-[#1DB954] text-white'
                          : 'bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {size === 'a4' ? 'A4' : 'Letter'}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleGeneratePDF}
                className="inline-flex items-center px-3 sm:px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-[#1DB954] hover:bg-[#1ed760] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1DB954] transition-colors"
              >
                <FileDown className="w-5 h-5 mr-2" />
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

export default App;
