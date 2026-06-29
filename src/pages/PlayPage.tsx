import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../play/components/Header.tsx';
import Main from '../play/components/Main.tsx';
import {
  isConnected,
  logout,
  redirectToSpotifyLogin,
} from '../utils/spotifyAuth.ts';

export function PlayPage() {
  const [connected, setConnected] = useState(isConnected());
  const [sdkReady, setSdkReady] = useState(false);
  const [resetTrigger, setResetTrigger] = useState(0);
  const [smallHeader, setSmallHeader] = useState(false);

  useEffect(() => {
    if (window.Spotify) {
      setSdkReady(true);
      return;
    }
    window.onSpotifyWebPlaybackSDKReady = () => setSdkReady(true);
    if (!document.getElementById('spotify-sdk')) {
      const script = document.createElement('script');
      script.id = 'spotify-sdk';
      script.src = 'https://sdk.scdn.co/spotify-player.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const handleLogout = () => {
    logout();
    setConnected(false);
    setResetTrigger((prev) => prev + 1);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Header
        onLogoClick={() => setResetTrigger((prev) => prev + 1)}
        small={smallHeader}
      />

      {!connected ? (
        <div className="flex flex-col items-center gap-4">
          <button
            onClick={() => redirectToSpotifyLogin()}
            className="btn-party text-lg"
          >
            Connect Spotify
          </button>
          <p className="max-w-xs text-center text-sm text-white/50">
            Playback needs a Spotify Premium account.
          </p>
        </div>
      ) : sdkReady ? (
        <Main resetTrigger={resetTrigger} isActive={setSmallHeader} />
      ) : null}

      {connected ? (
        <button
          onClick={handleLogout}
          className="mt-12 font-semibold text-white/50 transition-colors hover:text-party-pink"
        >
          Log out
        </button>
      ) : null}

      <Link
        to="/"
        className="mt-8 text-sm text-white/40 transition-colors hover:text-party-pink"
      >
        ← Home
      </Link>
    </div>
  );
}
