import React, { useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';
import { Equalizer } from './Equalizer';
import { PlayIcon } from './icons/PlayIcon';
import { PauseIcon } from './icons/PauseIcon';
import { formatTime } from '../util/functions';

interface PlayingViewProps {
  player: Spotify.Player | null;
  onReset: () => void;
  onScanAgain: () => void;
}

export const PlayingView: React.FC<PlayingViewProps> = ({
  player,
  onReset,
  onScanAgain,
}) => {
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!player) return;

    const handler = (state: Spotify.PlaybackState | null) => {
      if (!state) return;
      setDuration(state.duration);
      setPosition(state.position);
      setPaused(state.paused);
    };

    player.addListener('player_state_changed', handler);
    player.getCurrentState().then(handler);

    return () => {
      player.removeListener('player_state_changed', handler);
    };
  }, [player]);

  // Advance the bar smoothly between SDK state updates.
  useEffect(() => {
    if (paused || duration === 0) return;
    const interval = setInterval(() => {
      setPosition((prev) => Math.min(prev + 500, duration));
    }, 500);
    return () => clearInterval(interval);
  }, [paused, duration]);

  const progress = duration > 0 ? (position / duration) * 100 : 0;
  const remaining = Math.max(0, duration - position);

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <div className="relative flex flex-col items-center">
        <button onClick={onReset} aria-label="Stop and reset" className="mb-2">
          <Disc3
            className={`h-16 w-16 text-party-pink drop-shadow-[0_0_18px_rgba(255,46,151,0.6)] ${
              paused ? '' : 'animate-spin [animation-duration:3s]'
            }`}
          />
        </button>
        <Equalizer />
        <div className="pointer-events-none absolute inset-0 bg-gradient-radial-t from-transparent via-nightdark/40 to-nightdark" />
      </div>

      <div className="mb-8 flex w-full max-w-sm flex-col items-center gap-4">
        <div className="w-full">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-party-grad transition-[width] duration-500 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-sm font-medium text-white/50">
            <span>{formatTime(position)}</span>
            <span>-{formatTime(remaining)}</span>
          </div>
        </div>

        <button
          onClick={() => player?.togglePlay()}
          aria-label={paused ? 'Play' : 'Pause'}
          className="btn-party rounded-full p-4"
        >
          {paused ? (
            <PlayIcon className="w-7 h-7" />
          ) : (
            <PauseIcon className="w-7 h-7" />
          )}
        </button>
      </div>

      <button onClick={onScanAgain} className="btn-party">
        Scan again
      </button>
    </div>
  );
};
