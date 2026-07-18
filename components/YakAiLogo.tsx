"use client";

import React from "react";
import Image from "next/image";

interface YakAiLogoProps {
  className?: string;
  size?: number;
}

export const YakAiLogo: React.FC<YakAiLogoProps> = ({ className = "", size = 52 }) => {
  return (
    <div className={`flex items-center justify-center select-none ${className}`}>
      <Image
        src="/images/logopp.jpg"
        alt="Yak AI Logo"
        width={size}
        height={size}
        priority
        style={{ objectFit: "contain", borderRadius: "50%" }}
      />
    </div>
  );
};
