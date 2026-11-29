export function StegnogramLogo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer Swiss grid frame */}
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="2"
        stroke="currentColor"
        strokeWidth="2"
      />
      {/* Internal 2x2 hairline grid */}
      <line x1="16" y1="2" x2="16" y2="30" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.35" />
      <line x1="2" y1="16" x2="30" y2="16" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.35" />
      {/* Solid geometric blocks */}
      <rect x="6" y="6" width="6" height="6" fill="currentColor" />
      <rect x="20" y="20" width="6" height="6" fill="currentColor" />
      {/* Hidden LSB signal bit in Swiss Red */}
      <rect x="20" y="6" width="6" height="6" fill="#DC2626" />
      <rect x="6" y="20" width="6" height="6" fill="currentColor" fillOpacity="0.2" />
    </svg>
  );
}
