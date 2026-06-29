import React from 'react';

interface IconProps {
  className?: string;
}

export const PauseIcon: React.FC<IconProps> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
  </svg>
);
