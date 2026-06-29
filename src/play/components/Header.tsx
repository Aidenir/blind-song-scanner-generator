import React from 'react';
import spotifyLogo from '../assets/img/Spotify_Full_Logo_RGB_Green.png';

interface HeaderProps {
  onLogoClick: () => void;
  small: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onLogoClick, small }) => (
  <div className="flex flex-col items-center mb-10">
    <h1
      onClick={onLogoClick}
      className="gradient-text cursor-pointer text-center font-display text-3xl font-black uppercase tracking-tight transition-transform hover:scale-105 sm:text-4xl"
    >
      Blind Song Scanner
    </h1>
    {small ? null : (
      <div className="mt-4 flex flex-col items-center">
        <p className="max-w-xs text-center text-white/60">
          Scan a card. Hear the track. Don't peek.
        </p>
        <div className="mt-4 flex items-center gap-2 text-[11px] uppercase tracking-widest text-white/40">
          Powered by
          <img src={spotifyLogo} alt="Spotify" className="h-4 w-auto" />
        </div>
      </div>
    )}
  </div>
);
