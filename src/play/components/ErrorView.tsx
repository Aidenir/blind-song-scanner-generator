import React from 'react';
import { ErrorIcon } from './icons/ErrorIcon';

interface ErrorViewProps {
  onRetry: () => void;
}

export const ErrorView: React.FC<ErrorViewProps> = ({ onRetry }) => (
  <div className="flex flex-col items-center justify-center p-4">
    <div className="flex flex-col items-center">
      <div className="w-20 h-20 mb-6 rounded-full bg-party-pink flex items-center justify-center shadow-glow">
        <ErrorIcon className="w-12 h-12 text-night" />
      </div>
      <h2 className="text-white font-display text-2xl font-bold mb-4 text-center">
        That's not a song card
      </h2>
      <p className="text-white/60 text-center mb-8 max-w-md">
        The scanned QR code isn't a valid Spotify track link. <br />
        Scan a card with a link like:
      </p>
      <div className="surface px-4 py-2 mb-8">
        <p className="font-mono text-sm text-white/70 text-center max-w-md">
          https://open.spotify.com/track/...
        </p>
      </div>
    </div>
    <button onClick={onRetry} className="btn-party">
      Try again
    </button>
  </div>
);
