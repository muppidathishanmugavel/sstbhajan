import React from 'react';

export const BrandLogo: React.FC<{ size?: 'sm' | 'md' | 'lg'; lightText?: boolean }> = ({
  size = 'md',
  lightText = false,
}) => {
  const iconDim =
    size === 'sm'
      ? 'h-10 w-10 p-0.5'
      : size === 'lg'
        ? 'h-28 w-28 sm:h-32 sm:w-32 p-1.5'
        : 'h-16 w-16 p-1';
  const titleSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-xl';

  return (
    <div
      className={`select-none ${
        size === 'lg'
          ? 'flex flex-col items-center text-center gap-3'
          : 'inline-flex items-center gap-3'
      }`}
    >
      <img
        src="/sri-bhakti-logo.png"
        alt="Sri Bhakti – கோவில் கலசம், ஓலைச்சுவடி மற்றும் தாமரை சின்னம்"
        className={`${iconDim} shrink-0 rounded-full bg-[#FBF6EC] object-cover border-2 border-[#D9AF5B] shadow-md`}
      />

      <div className="leading-tight whitespace-nowrap">
        <div
          className={`font-tamil-serif font-bold tracking-wider ${titleSize} ${
            lightText ? 'text-[#F6E2B3]' : 'text-[#5B1A18]'
          }`}
        >
          Sri Bhakti
        </div>
        <div
          className={`text-xs sm:text-sm font-medium ${
            lightText ? 'text-[#E7CFA0]' : 'text-[#7A4B2A]'
          }`}
        >
          தமிழ் பக்திப் பாடல்கள்
        </div>
      </div>
    </div>
  );
};

export const TempleDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-3 my-4 ${className}`} aria-hidden="true">
    <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#C6922C]/70 to-[#C6922C]" />
    <svg viewBox="0 0 32 20" className="w-8 h-5 text-[#C6922C]" fill="currentColor">
      <path d="M16 1 L20 7 H12 Z" />
      <circle cx="16" cy="13" r="3" />
      <path d="M4 13 Q10 8 13 13 Q10 18 4 13 Z" opacity="0.7" />
      <path d="M28 13 Q22 8 19 13 Q22 18 28 13 Z" opacity="0.7" />
    </svg>
    <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#C6922C]/70 to-[#C6922C]" />
  </div>
);
