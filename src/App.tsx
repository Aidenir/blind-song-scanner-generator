import { useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { LandingPage } from './pages/LandingPage';
import { GeneratePage } from './pages/GeneratePage';
import { PlayPage } from './pages/PlayPage';
import {
  handleAuthRedirect,
  takeReturnTo,
  isConnected,
  logout,
} from './utils/spotifyAuth';
import { fetchCurrentUser, type SpotifyUser } from './utils/spotify';

function App() {
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  // Auth state lives here so the whole app re-renders the moment a login
  // completes — no manual refresh needed after the OAuth redirect.
  const [connected, setConnected] = useState(isConnected());
  const [user, setUser] = useState<SpotifyUser | null>(null);
  const navigate = useNavigate();
  // Guard against React StrictMode invoking the effect twice: only the first
  // run may process the redirect, so the token exchange finishes before we
  // flip `connected` and navigate.
  const handledRedirect = useRef(false);

  useEffect(() => {
    if (handledRedirect.current) return;
    handledRedirect.current = true;

    (async () => {
      try {
        await handleAuthRedirect();
        setConnected(isConnected());
        const returnTo = takeReturnTo();
        const here = window.location.pathname + window.location.search;
        if (returnTo && returnTo !== here) {
          navigate(returnTo, { replace: true });
        }
      } catch (err) {
        takeReturnTo();
        setAuthError(
          err instanceof Error ? err.message : 'Spotify authorization failed',
        );
      } finally {
        setReady(true);
      }
    })();
  }, [navigate]);

  // Load the profile for the account box whenever we're connected.
  useEffect(() => {
    if (!connected) {
      setUser(null);
      return;
    }
    let cancelled = false;
    fetchCurrentUser()
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [connected]);

  const handleSignOut = () => {
    logout();
    setConnected(false);
  };

  if (!ready) {
    return <div className="min-h-screen bg-black" />;
  }

  return (
    <>
      {connected && (
        <div className="fixed right-3 top-3 z-50 sm:right-4 sm:top-4">
          <div className="surface flex items-center gap-2 px-3 py-1.5 text-xs">
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                alt=""
                className="h-5 w-5 rounded-full object-cover"
              />
            ) : (
              <span className="h-2 w-2 rounded-full bg-[#1DB954]" />
            )}
            <span className="hidden max-w-[10rem] truncate text-white/80 sm:inline">
              {user?.displayName ?? 'Spotify connected'}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 font-semibold text-white/70 transition-colors hover:text-party-pink"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      )}

      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/generate"
          element={<GeneratePage authError={authError} connected={connected} />}
        />
        <Route path="/play" element={<PlayPage connected={connected} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
