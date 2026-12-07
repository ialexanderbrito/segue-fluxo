import React from 'react';

export const KoiSvg: React.FC<{ className?: string }> = ({
  className = 'w-8 h-5',
}) => (
  <svg viewBox="0 0 120 60" fill="none" className={className} aria-hidden="true">
    {/* Tail fin */}
    <path
      d="M28 30C18 18 6 12 2 18C6 26 8 30 2 42C6 48 18 42 28 30Z"
      fill="#FF3B1D"
    />
    {/* Pectoral fins */}
    <path d="M62 18C54 8 44 8 46 18L62 22Z" fill="#FF6B2B" />
    <path d="M62 42C54 52 44 52 46 42L62 38Z" fill="#FF6B2B" />
    {/* Body */}
    <path
      d="M26 30C38 14 74 10 102 22C112 26 116 28 116 30C116 32 112 34 102 38C74 50 38 46 26 30Z"
      fill="#FF4B1F"
    />
    {/* Dorsal highlight */}
    <path
      d="M44 26C58 19 82 19 98 25C84 26 60 27 44 26Z"
      fill="#FF8A3D"
      opacity="0.85"
    />
    {/* Eye */}
    <circle cx="99" cy="26" r="2.6" fill="#06214D" />
    <circle cx="100" cy="25.2" r="0.9" fill="#FFFFFF" />
  </svg>
);

export const FishToken: React.FC<{
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}> = ({ size = 'md', className = '' }) => {
  const dims =
    size === 'sm'
      ? 'w-6 h-6'
      : size === 'lg'
        ? 'w-11 h-11'
        : 'w-8 h-8';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#9BEFFF] via-[#34C6F0] to-[#0066CC] border-2 border-white shadow-md shrink-0 ${dims} ${className}`}
      title="Ficha de Peixe (penalidade)"
    >
      <KoiSvg className="w-[78%] h-auto -rotate-12" />
    </span>
  );
};
