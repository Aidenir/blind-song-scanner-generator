import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Smartphone } from 'lucide-react';
import QRCode from 'qrcode';
import { Header } from '../play/components/Header.tsx';
import Main from '../play/components/Main.tsx';
import { SpotifyConnect } from '../components/SpotifyConnect.tsx';

interface PlayPageProps {
  connected: boolean;
}

// The game needs a rear camera to scan the cards, so it only really works on a
// phone. Detect touch/mobile devices; everything else gets a "use your phone"
// nudge instead of a camera that never opens.
function isLikelyMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const mobileUa = /Android|iPhone|iPad|iPod|Opera Mini|IEMobile|Mobile/i.test(
    ua,
  );
  // iPadOS 13+ reports as "Macintosh" but is a touch device.
  const iPadOs = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  const coarsePointer =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(pointer: coarse)').matches;
  return mobileUa || iPadOs || !!coarsePointer;
}

export function PlayPage({ connected }: PlayPageProps) {
  const [sdkReady, setSdkReady] = useState(false);
  const [resetTrigger] = useState(0);
  const [smallHeader, setSmallHeader] = useState(false);
  const [isMobile] = useState(isLikelyMobile);
  const [phoneQr, setPhoneQr] = useState<string | null>(null);
  const navigate = useNavigate();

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

  // A QR of this page so desktop visitors can hop straight to it on their phone.
  useEffect(() => {
    if (isMobile) return;
    QRCode.toDataURL(window.location.href, { margin: 1, width: 320 })
      .then(setPhoneQr)
      .catch(() => {});
  }, [isMobile]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Header onLogoClick={() => navigate('/')} small={smallHeader} />

      {!isMobile ? (
        <div className="surface flex max-w-sm flex-col items-center gap-4 p-6 text-center">
          <Smartphone className="h-10 w-10 text-party-pink" />
          <h2 className="font-display text-xl font-bold text-white">
            Open this on your phone
          </h2>
          <p className="text-sm text-white/60">
            The game scans the QR code on each card with your camera, so it
            needs a phone. Scan this code to open the player on yours.
          </p>
          {phoneQr && (
            <div className="rounded-xl bg-white p-3">
              <img
                src={phoneQr}
                alt="QR to open on your phone"
                className="h-40 w-40"
              />
            </div>
          )}
          <p className="break-all text-xs text-white/40">
            {window.location.host}
            {window.location.pathname}
          </p>
        </div>
      ) : !connected ? (
        <div className="w-full max-w-sm">
          <SpotifyConnect hint="Playback needs a Spotify Premium account." />
        </div>
      ) : sdkReady ? (
        <Main resetTrigger={resetTrigger} isActive={setSmallHeader} />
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
