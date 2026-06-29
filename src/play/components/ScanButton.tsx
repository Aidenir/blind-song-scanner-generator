import React from 'react';
import { MusicIcon } from './icons/MusicIcon';

interface ScanButtonProps {
  onClick: () => void;
}

export const ScanButton: React.FC<ScanButtonProps> = ({ onClick }) => (
  <button onClick={onClick} className="btn-party py-4 px-10 text-lg">
    <MusicIcon className="w-6 h-6" />
    Scan a card
  </button>
);
