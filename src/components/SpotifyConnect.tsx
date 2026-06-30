import { useState } from 'react';
import {
  REDIRECT_URI,
  getStoredClientId,
  redirectToSpotifyLogin,
  setClientId,
} from '../utils/spotifyAuth';

interface SpotifyConnectProps {
  // Small line shown under the Connect button.
  hint?: string;
  // An OAuth-redirect error surfaced by the app, shown above the setup panel.
  authError?: string | null;
}

// Connect-to-Spotify button plus an optional "use your own Spotify app" panel
// (Client ID entry + setup instructions). Shared by the generator and player so
// either entry point can configure Spotify.
export function SpotifyConnect({
  hint,
  authError = null,
}: SpotifyConnectProps) {
  const [clientId, setClientIdInput] = useState(() => getStoredClientId());
  const [clientIdSaved, setClientIdSaved] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleConnect = () => {
    setConnectError(null);
    redirectToSpotifyLogin().catch((err) =>
      setConnectError(
        err instanceof Error ? err.message : 'Could not start Spotify login',
      ),
    );
  };

  const handleSaveClientId = () => {
    setClientId(clientId);
    setClientIdSaved(true);
    setConnectError(null);
  };

  const handleCopyRedirect = () => {
    navigator.clipboard?.writeText(REDIRECT_URI).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      },
      () => {},
    );
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleConnect}
        className="btn-party w-full"
      >
        Connect Spotify
      </button>
      {hint && <p className="text-center text-xs text-white/50">{hint}</p>}
      {(authError || connectError) && (
        <p className="text-center text-sm text-party-pink">
          {authError ?? connectError}
        </p>
      )}

      <details className="rounded-xl border border-white/10 bg-white/5 p-4 text-left">
        <summary className="cursor-pointer select-none text-sm font-semibold text-white/80">
          Use your own Spotify app
        </summary>
        <div className="mt-3 space-y-3 text-xs leading-relaxed text-white/60">
          <p>
            By default this uses a shared Spotify app. To use your own, create
            one and paste its Client ID below.
          </p>
          <ol className="list-decimal space-y-1.5 pl-4">
            <li>
              Open the{' '}
              <a
                href="https://developer.spotify.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="text-party-pink underline"
              >
                Spotify Developer Dashboard
              </a>{' '}
              and click <span className="text-white">Create app</span>.
            </li>
            <li>
              Under <span className="text-white">APIs used</span>, tick{' '}
              <span className="text-white">Web API</span> (and{' '}
              <span className="text-white">Web Playback SDK</span> if you'll use
              the player).
            </li>
            <li>
              Add this exact <span className="text-white">Redirect URI</span>:
              <span className="mt-1 flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded bg-black/40 px-2 py-1 text-party-cyan">
                  {REDIRECT_URI}
                </code>
                <button
                  type="button"
                  onClick={handleCopyRedirect}
                  className="flex-shrink-0 rounded border border-white/15 px-2 py-1 font-semibold text-white/70 hover:bg-white/10"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </span>
            </li>
            <li>
              Leave the app type as a web app — no client secret is needed (this
              uses PKCE).
            </li>
            <li>
              Save, then copy the app's{' '}
              <span className="text-white">Client ID</span> and paste it here.
            </li>
          </ol>
          <div className="flex gap-2">
            <input
              type="text"
              value={clientId}
              onChange={(e) => {
                setClientIdInput(e.target.value);
                setClientIdSaved(false);
              }}
              placeholder="Your Spotify Client ID"
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white placeholder-white/30 focus:border-party-pink focus:outline-none focus:ring-1 focus:ring-party-pink"
            />
            <button
              type="button"
              onClick={handleSaveClientId}
              className="flex-shrink-0 rounded-lg border border-white/15 px-3 py-2 font-semibold text-white/80 hover:bg-white/10"
            >
              Save
            </button>
          </div>
          {clientIdSaved && (
            <p className="text-party-cyan">Saved — now hit Connect Spotify.</p>
          )}
        </div>
      </details>
    </div>
  );
}
