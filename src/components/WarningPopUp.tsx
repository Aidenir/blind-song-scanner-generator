import React from 'react';

interface WarningPopUpProps {
  message: string;
  onContinue: () => void;
  onCancel: () => void;
}

export const WarningPopUp: React.FC<WarningPopUpProps> = ({
  message,
  onContinue,
  onCancel,
}) => {
  return (
    <div
      id="popup"
      className="fixed inset-0 flex items-center justify-center z-50"
    >
      <div className="absolute inset-0 bg-nightdark/70 backdrop-blur-sm"></div>
      <div className="surface relative mx-auto max-w-sm p-6">
        <button
          onClick={onCancel}
          className="absolute right-3 top-3 text-white/40 hover:text-white"
        >
          <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24">
            <path d="M18.3 5.71a1 1 0 00-1.41 0L12 10.59 7.11 5.7A1 1 0 105.7 7.11L10.59 12l-4.89 4.89a1 1 0 101.41 1.41L12 13.41l4.89 4.89a1 1 0 001.41-1.41L13.41 12l4.89-4.89a1 1 0 000-1.4z" />
          </svg>
        </button>
        <h2 className="mb-3 font-display text-xl font-bold text-white">
          Hold up
        </h2>
        <p className="mb-6 text-sm text-white/70">{message}</p>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} className="btn-party px-5 py-2">
            Cancel
          </button>
          <button onClick={onContinue} className="btn-ghost">
            Continue
          </button>
        </div>
      </div>
    </div>
  );
};
