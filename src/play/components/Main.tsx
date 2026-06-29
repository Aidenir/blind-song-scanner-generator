import { useEffect, useState } from 'react';
import { ScanButton } from './ScanButton.tsx';
import { PlayingView } from './PlayingView.tsx';
import { ErrorView } from './ErrorView.tsx';
import { QrScanner } from '@yudiel/react-qr-scanner';
import { LoadingIcon } from './icons/LoadingIcon.tsx';
import { getAccessToken } from '../../utils/spotifyAuth.ts';

interface MainProps {
  resetTrigger: number;
  isActive: (active: boolean) => void;
}

function Main({ resetTrigger, isActive }: MainProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedUrl, setScannedUrl] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [spotifyPlayer, setSpotifyPlayer] = useState<Spotify.Player | null>(
    null,
  );

  useEffect(() => {
    if (isScanning || isError || scannedUrl) {
      isActive(true);
    } else {
      isActive(false);
    }
  }, [isScanning, isError, scannedUrl]);

  useEffect(() => {
    if (resetTrigger > 0) {
      resetToStart();
    }
  }, [resetTrigger]);

  useEffect(() => {
    const spotifyPlayer = new window.Spotify.Player({
      name: 'Blind Song Scanner',
      getOAuthToken: async (callback: (token: string) => void) => {
        try {
          callback(await getAccessToken());
        } catch (error) {
          console.error('Failed to provide Spotify token:', error);
        }
      },
      volume: 0.5,
    });

    spotifyPlayer.addListener('ready', ({ device_id }) => {
      setDeviceId(device_id);
    });

    spotifyPlayer.addListener('not_ready', ({ device_id }) => {
      console.log('Device ID has gone offline', device_id);
    });

    spotifyPlayer.addListener('initialization_error', ({ message }) => {
      console.error('Initialization error:', message);
    });

    spotifyPlayer.addListener('authentication_error', ({ message }) => {
      console.error('Authentication error:', message);
    });

    spotifyPlayer.addListener('account_error', ({ message }) => {
      console.error('Account error:', message);
    });

    spotifyPlayer.addListener('playback_error', ({ message }) => {
      console.error('Playback error:', message);
    });

    spotifyPlayer.connect().then(() => {});

    setSpotifyPlayer(spotifyPlayer);
  }, []);

  useEffect(() => {
    if (spotifyPlayer && scannedUrl && deviceId) {
      const spotifyUri = scannedUrl
        .replace('https://open.spotify.com/track/', 'spotify:track:')
        .split('?')[0];

      getAccessToken().then((token) => {
        fetch(
          `https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`,
          {
            method: 'PUT',
            body: JSON.stringify({ uris: [spotifyUri] }),
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          },
        );
      });
    }
  }, [spotifyPlayer, scannedUrl]);

  const handleScan = (result: string) => {
    if (result?.startsWith('https://open.spotify.com/')) {
      setScannedUrl(result);
      setIsScanning(false);
    } else {
      setIsError(true);
      setIsScanning(false);
    }
  };

  const handleError = (error: Error) => {
    console.error(error);
    setIsError(true);
    setIsScanning(false);
  };

  const resetScanner = () => {
    setScannedUrl(null);
    setIsError(false);
    setIsScanning(true);
    if (spotifyPlayer) {
      spotifyPlayer.pause();
    }
  };

  const resetToStart = () => {
    setScannedUrl(null);
    setIsError(false);
    setIsScanning(false);
    if (spotifyPlayer) {
      spotifyPlayer.pause();
    }
  };

  if (isError) {
    return <ErrorView onRetry={resetScanner} />;
  }

  if (scannedUrl) {
    return (
      <PlayingView
        player={spotifyPlayer}
        onReset={resetToStart}
        onScanAgain={resetScanner}
      />
    );
  }

  return isScanning ? (
    <div className="w-full max-w-md rounded-2xl overflow-hidden shadow-2xl shadow-party-pink/30 ring-1 ring-white/10">
      <QrScanner
        onDecode={handleScan}
        onError={handleError}
        scanDelay={500}
        hideCount
        audio={false}
        constraints={{
          facingMode: 'environment',
        }}
      />
    </div>
  ) : deviceId !== null ? (
    <ScanButton onClick={() => setIsScanning(true)} />
  ) : (
    <LoadingIcon />
  );
}

export default Main;
