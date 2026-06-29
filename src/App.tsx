import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { GeneratePage } from './pages/GeneratePage';
import { PlayPage } from './pages/PlayPage';
import { handleAuthRedirect, takeReturnTo } from './utils/spotifyAuth';

function App() {
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const navigate = useNavigate();

  // Handle the Spotify OAuth redirect once, on any route, then return to the
  // page that started the login.
  useEffect(() => {
    (async () => {
      try {
        await handleAuthRedirect();
        const returnTo = takeReturnTo();
        if (returnTo && returnTo !== window.location.pathname) {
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

  if (!ready) {
    return <div className="min-h-screen bg-black" />;
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/generate"
        element={<GeneratePage authError={authError} />}
      />
      <Route path="/play" element={<PlayPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
