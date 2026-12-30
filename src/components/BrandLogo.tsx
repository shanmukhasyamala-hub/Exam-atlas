import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Renders the attached circular open-book-compass Exam Atlas seal
 * cleanly cropped via SVG viewBox with paper-seamless blending.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 rounded-full overflow-hidden ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="216 215 592 594"
        width={size}
        height={size}
        className="w-full h-full mix-blend-multiply select-none"
        role="img"
        aria-label="Exam Atlas Emblem"
      >
        <image
          href="/assets/aistudio/image_ab5addb5.png"
          x="0"
          y="0"
          width="1024"
          height="1024"
          preserveAspectRatio="none"
        />
      </svg>
    </span>
  );
};
