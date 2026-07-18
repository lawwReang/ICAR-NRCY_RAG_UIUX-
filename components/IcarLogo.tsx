"use client";

import React from "react";

interface IcarLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  lightMode?: boolean;
}

export const IcarLogo: React.FC<IcarLogoProps> = ({
  className = "",
  size = 56,
  showText = false,
  lightMode = false,
}) => {
  const primaryColor = lightMode ? "#129b4c" : "#10b981";
  const textColor = lightMode ? "#129b4c" : "#f5f4ed";

  return (
    <div className={`flex flex-col items-center justify-center select-none ${className}`}>
      <svg
        width={size}
        height={size * 1.05}
        viewBox="0 0 100 105"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="transition-transform duration-300 hover:scale-105"
      >
        <circle cx="50" cy="48" r="30" stroke={primaryColor} strokeWidth="1.5" fill="none" opacity={lightMode ? 1 : 0.85} />
        <path d="M 42 74 C 32 60 22 35 16 10" stroke={primaryColor} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M 45 76 C 36 62 28 35 24 10" stroke={primaryColor} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M 47 78 C 41 64 34 35 32 10" stroke={primaryColor} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M 53 78 C 59 64 66 35 68 10" stroke={primaryColor} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M 55 76 C 64 62 72 35 76 10" stroke={primaryColor} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M 58 74 C 68 60 78 35 84 10" stroke={primaryColor} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <line x1="50" y1="78" x2="50" y2="28" stroke={primaryColor} strokeWidth="2" strokeLinecap="round" />
        <path d="M 50 30 Q 42 26 44 22 Q 49 24 50 30" fill={primaryColor} />
        <path d="M 50 30 Q 58 26 56 22 Q 51 24 50 30" fill={primaryColor} />
        <path d="M 50 38 Q 41 33 42 28 Q 48 31 50 38" fill={primaryColor} />
        <path d="M 50 38 Q 59 33 58 28 Q 52 31 50 38" fill={primaryColor} />
        <path d="M 50 46 Q 40 40 41 34 Q 48 38 50 46" fill={primaryColor} />
        <path d="M 50 46 Q 60 40 59 34 Q 52 38 50 46" fill={primaryColor} />
        <path d="M 50 54 Q 39 47 40 41 Q 47 45 50 54" fill={primaryColor} />
        <path d="M 50 54 Q 61 47 60 41 Q 53 45 50 54" fill={primaryColor} />
        <path d="M 50 62 Q 38 54 39 48 Q 47 52 50 62" fill={primaryColor} />
        <path d="M 50 62 Q 62 54 61 48 Q 53 52 50 62" fill={primaryColor} />
        <path d="M 50 70 Q 37 61 38 55 Q 46 59 50 70" fill={primaryColor} />
        <path d="M 50 70 Q 63 61 62 55 Q 54 59 50 70" fill={primaryColor} />
        <path d="M 50 78 Q 38 69 40 63 Q 47 67 50 78" fill={primaryColor} />
        <path d="M 50 78 Q 62 69 60 63 Q 53 67 50 78" fill={primaryColor} />
        <circle cx="50" cy="83" r="1.5" fill={primaryColor} />
      </svg>

      {showText && (
        <div className="text-center mt-1.5 flex flex-col items-center leading-none">
          <span className="text-[10px] font-semibold tracking-wide font-serif mb-0.5" style={{ color: textColor }}>
            भाकृअनुप
          </span>
          <span className="text-[12px] font-extrabold tracking-widest font-serif" style={{ color: textColor }}>
            ICAR
          </span>
        </div>
      )}
    </div>
  );
};
