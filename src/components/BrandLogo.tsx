import React from 'react';

export const BrandLogo: React.FC<{ size?: 'sm' | 'md' | 'lg'; lightText?: boolean }> = ({
  size = 'md',
  lightText = false,
}) => {
  const iconDim = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-20 w-20' : 'h-12 w-12';
  const titleSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg
        viewBox="0 0 120 120"
        className={`${iconDim} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <rect x="4" y="4" width="112" height="112" rx="18" fill="#5B1A18" stroke="#D9AF5B" strokeWidth="3" />
        <rect x="11" y="11" width="98" height="98" rx="13" fill="none" stroke="#C6922C" strokeWidth="1" strokeDasharray="3 3" />
        {/* Temple Gopuram Arch */}
        <path d="M60 18 L69 29 H51 Z" fill="#E9C87B" />
        <path d="M40 33 Q60 22 80 33" stroke="#D9AF5B" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* Deepam Flame */}
        <path d="M60 35 C64 41 65 47 60 51 C55 47 56 41 60 35 Z" fill="#F8D878" />
        <path d="M49 53 H71 L67 59 H53 Z" fill="#D9AF5B" />
        {/* Open Devotional Book */}
        <path
          d="M24 67 C38 62 49 64 60 72 C71 64 82 62 96 67 V97 C82 92 71 94 60 101 C49 94 38 92 24 97 Z"
          fill="#FBF6EC"
          stroke="#D9AF5B"
          strokeWidth="2.2"
        />
        <line x1="60" y1="72" x2="60" y2="101" stroke="#8C4A27" strokeWidth="1.8" />
        <path d="M32 76 Q44 73 53 78" stroke="#C6922C" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M32 84 Q44 81 53 86" stroke="#C6922C" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M88 76 Q76 73 67 78" stroke="#C6922C" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M88 84 Q76 81 67 86" stroke="#C6922C" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </svg>

      <div className="leading-tight whitespace-nowrap">
        <div
          className={`font-tamil-serif font-bold tracking-wider ${titleSize} ${
            lightText ? 'text-[#F6E2B3]' : 'text-[#5B1A18]'
          }`}
        >
          SST BHAJAN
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
