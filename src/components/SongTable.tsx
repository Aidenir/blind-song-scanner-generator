import React from 'react';
import { Song } from '../types';
import { Pencil, AlertCircle } from 'lucide-react';

const TEXT_LENGTH_LIMIT = 65;

interface TextInputWithWarningProps {
  value: string;
  onChange: (value: string) => void;
  isLong: boolean;
}

const TextInputWithWarning: React.FC<TextInputWithWarningProps> = ({
  value,
  onChange,
  isLong,
}) => {
  return (
    <div className="flex w-full items-center">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`block w-full rounded-lg border px-2 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:ring-1 sm:text-sm ${
          isLong
            ? 'border-party-gold/40 bg-party-gold/10 focus:border-party-gold focus:ring-party-gold'
            : 'border-white/10 bg-white/5 focus:border-party-pink focus:ring-party-pink'
        }`}
      />
      {isLong && (
        <div className="group relative ml-2">
          <AlertCircle className="h-4 w-4 text-party-gold" />
          <div className="surface absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap px-3 py-2 text-xs text-white/70 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            Text is long and may not fit on the card
          </div>
        </div>
      )}
      <Pencil className="ml-2 h-4 w-4 text-white/30" />
    </div>
  );
};

interface SongTableProps {
  songs: Song[];
  onEdit: (index: number, field: keyof Song, value: string | number) => void;
}

export const SongTable: React.FC<SongTableProps> = ({ songs, onEdit }) => {
  return (
    <div className="-mx-3 overflow-x-auto sm:mx-0">
      <table className="min-w-full table-fixed">
        <thead>
          <tr className="border-b border-white/10">
            <th className="w-5/12 px-2 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/50 sm:px-4">
              Title
            </th>
            <th className="w-5/12 px-2 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/50 sm:px-4">
              Artist
            </th>
            <th className="w-2/12 px-2 py-3 text-left text-xs font-semibold uppercase tracking-wider text-white/50 sm:px-4">
              Year
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {songs.map((song, index) => (
            <tr key={index} className="transition-colors hover:bg-white/5">
              <td className="px-2 py-2 sm:px-4 sm:py-3">
                <TextInputWithWarning
                  value={song.title}
                  onChange={(value) => onEdit(index, 'title', value)}
                  isLong={song.title.length > TEXT_LENGTH_LIMIT}
                />
              </td>
              <td className="px-2 py-2 sm:px-4 sm:py-3">
                <TextInputWithWarning
                  value={song.artist}
                  onChange={(value) => onEdit(index, 'artist', value)}
                  isLong={song.artist.length > TEXT_LENGTH_LIMIT}
                />
              </td>
              <td className="px-2 py-2 sm:px-4 sm:py-3">
                <TextInputWithWarning
                  value={String(song.year ?? '')}
                  onChange={(value) => onEdit(index, 'year', value)}
                  isLong={false}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
